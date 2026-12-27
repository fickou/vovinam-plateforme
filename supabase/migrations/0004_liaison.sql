-- Relie une fiche membre au compte qui porte la même adresse e-mail (vérifiée par invitation).
-- Rien n'est relié si l'adresse figure sur plusieurs fiches, ou si le compte a déjà une fiche.
BEGIN;

CREATE OR REPLACE FUNCTION link_member_by_email() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.user_id IS NULL AND coalesce(NEW.email, '') <> ''
     AND NOT EXISTS (SELECT 1 FROM members m WHERE lower(m.email) = lower(NEW.email) AND m.id <> NEW.id) THEN
    SELECT p.id INTO NEW.user_id FROM profiles p
    WHERE lower(p.email) = lower(NEW.email)
      AND NOT EXISTS (SELECT 1 FROM members m WHERE m.user_id = p.id)
    LIMIT 1;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS members_link ON members;
CREATE TRIGGER members_link BEFORE INSERT OR UPDATE OF email ON members
  FOR EACH ROW EXECUTE FUNCTION link_member_by_email();

-- rattrapage des fiches existantes
UPDATE members SET email = email WHERE user_id IS NULL AND coalesce(email, '') <> '';

COMMIT;
