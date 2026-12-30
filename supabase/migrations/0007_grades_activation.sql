BEGIN;

-- 1. Compte activé : la personne a défini son mot de passe
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS activated_at timestamptz;
CREATE OR REPLACE FUNCTION mark_activated() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE profiles SET activated_at = coalesce(activated_at, now()) WHERE id = NEW.id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS on_password_set ON auth.users;
CREATE TRIGGER on_password_set AFTER UPDATE OF encrypted_password ON auth.users
  FOR EACH ROW WHEN (coalesce(NEW.encrypted_password, '') <> '' AND NEW.encrypted_password IS DISTINCT FROM OLD.encrypted_password)
  EXECUTE FUNCTION mark_activated();
UPDATE profiles p SET activated_at = u.last_sign_in_at FROM auth.users u
  WHERE u.id = p.id AND p.activated_at IS NULL AND coalesce(u.encrypted_password, '') <> '' AND u.last_sign_in_at IS NOT NULL;

-- 2. Historique des grades : on ajoute, on ne modifie ni ne supprime
CREATE TABLE grade_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members ON DELETE RESTRICT,
  grade text NOT NULL,
  awarded_on date NOT NULL DEFAULT current_date,
  note text,
  recorded_by uuid REFERENCES auth.users ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE grade_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY staff_read ON grade_history FOR SELECT TO authenticated
  USING (has_any_role('super_admin','admin','treasurer','coach'));
CREATE POLICY own_read ON grade_history FOR SELECT TO authenticated
  USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
REVOKE ALL ON grade_history FROM anon, authenticated;
GRANT SELECT ON grade_history TO authenticated;
GRANT ALL ON grade_history TO service_role;

CREATE OR REPLACE FUNCTION log_grade() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(NEW.grade, '') <> '' AND (TG_OP = 'INSERT' OR NEW.grade IS DISTINCT FROM OLD.grade) THEN
    INSERT INTO grade_history (member_id, grade, recorded_by) VALUES (NEW.id, NEW.grade, auth.uid());
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS members_grade_log ON members;
CREATE TRIGGER members_grade_log AFTER INSERT OR UPDATE OF grade ON members FOR EACH ROW EXECUTE FUNCTION log_grade();
INSERT INTO grade_history (member_id, grade, note)
  SELECT id, grade, 'Grade enregistré avant l’historique' FROM members WHERE coalesce(grade, '') <> '';

CREATE OR REPLACE FUNCTION record_grade(_member uuid, _grade text, _date date, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT coalesce(has_any_role('super_admin','admin','coach'), false) THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  IF coalesce(trim(_grade), '') = '' OR _date > current_date THEN RAISE EXCEPTION 'Grade ou date incorrect'; END IF;
  UPDATE members SET grade = trim(_grade) WHERE id = _member AND grade IS DISTINCT FROM trim(_grade);
  IF NOT FOUND THEN RAISE EXCEPTION 'Ce grade est déjà le grade actuel'; END IF;
  UPDATE grade_history SET awarded_on = _date, note = nullif(trim(_note), '') WHERE member_id = _member AND created_at = now();
END $$;
REVOKE EXECUTE ON FUNCTION record_grade(uuid, text, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION record_grade(uuid, text, date, text) TO authenticated;

-- 3. Demandes : une seule par adresse, déposées uniquement par la fonction serveur
DELETE FROM access_requests WHERE id IN (
  SELECT id FROM (SELECT id, row_number() OVER (PARTITION BY lower(trim(email))
    ORDER BY (status = 'approved') DESC, created_at DESC) AS n FROM access_requests) d WHERE n > 1);
UPDATE access_requests SET email = lower(trim(email));
CREATE UNIQUE INDEX access_requests_email ON access_requests (lower(email));
DROP POLICY IF EXISTS ask_access ON access_requests;
REVOKE INSERT ON access_requests FROM anon, authenticated;
CREATE TABLE access_attempts (email text NOT NULL, at timestamptz NOT NULL DEFAULT now());
ALTER TABLE access_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON access_attempts FROM anon, authenticated;
GRANT ALL ON access_attempts TO service_role;

-- 4. Textes des documents, partagés entre responsables
CREATE TABLE documents (
  kind text PRIMARY KEY CHECK (char_length(kind) <= 40),
  content jsonb NOT NULL CHECK (pg_column_size(content) < 20000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY staff_all ON documents TO authenticated
  USING (has_any_role('super_admin','admin','treasurer','coach'))
  WITH CHECK (has_any_role('super_admin','admin','treasurer','coach'));
REVOKE ALL ON documents FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO authenticated;
GRANT ALL ON documents TO service_role;

ALTER PUBLICATION supabase_realtime ADD TABLE grade_history, documents;
COMMIT;
