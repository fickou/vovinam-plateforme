-- Vovinam UGB : nouvelle base (projet Supabase NEUF). Montants en FCFA entiers.
BEGIN;

CREATE TYPE app_role AS ENUM ('super_admin','admin','treasurer','coach','member');
CREATE TYPE member_status AS ENUM ('new','active','suspended','former');
CREATE TYPE request_status AS ENUM ('pending','approved','rejected','duplicate');
CREATE TYPE payment_type AS ENUM ('registration','monthly','annual','other');
CREATE TYPE payment_method AS ENUM ('cash','wave','transfer','other');
CREATE TYPE payment_status AS ENUM ('pending','validated','rejected');
CREATE TYPE operation_kind AS ENUM ('expense','income');
CREATE TYPE order_status AS ENUM ('pending','paid','delivered');

-- Comptes
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '', last_name text NOT NULL DEFAULT '',
  email text, phone text, birth_date date, avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'member'
);
CREATE TABLE access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL, last_name text NOT NULL,
  email text NOT NULL, phone text,
  status request_status NOT NULL DEFAULT 'pending',
  handled_by uuid REFERENCES auth.users, handled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Club
CREATE TABLE members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users ON DELETE SET NULL,
  member_number text UNIQUE,
  first_name text NOT NULL, last_name text NOT NULL,
  phone text, email text, birth_date date, photo_path text,
  guardian_name text, guardian_phone text,
  grade text,
  status member_status NOT NULL DEFAULT 'active',
  joined_on date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  start_date date NOT NULL, end_date date NOT NULL CHECK (end_date > start_date),
  registration_fee int NOT NULL CHECK (registration_fee >= 0),
  monthly_fee int NOT NULL CHECK (monthly_fee >= 0),
  annual_total int NOT NULL CHECK (annual_total >= 0),
  is_active boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX one_active_season ON seasons (is_active) WHERE is_active;
CREATE TABLE board_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES seasons,
  member_id uuid NOT NULL REFERENCES members,
  position text NOT NULL,
  UNIQUE (season_id, member_id),
  UNIQUE (season_id, position)
);

-- Finances
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members,
  season_id uuid NOT NULL REFERENCES seasons,
  type payment_type NOT NULL,
  month int CHECK (month BETWEEN 1 AND 12),
  amount int NOT NULL CHECK (amount > 0 AND amount <= 500000),
  method payment_method NOT NULL,
  status payment_status NOT NULL DEFAULT 'pending',
  paid_on date NOT NULL DEFAULT current_date,
  proof_path text, notes text,
  recorded_by uuid REFERENCES auth.users,
  validated_by uuid REFERENCES auth.users, validated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((type = 'monthly') = (month IS NOT NULL))
);
CREATE UNIQUE INDEX one_payment_per_month ON payments (member_id, season_id, month)
  WHERE type = 'monthly' AND status <> 'rejected';
CREATE UNIQUE INDEX one_registration_per_season ON payments (member_id, season_id)
  WHERE type = 'registration' AND status <> 'rejected';
CREATE TABLE operations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id uuid NOT NULL REFERENCES seasons,
  kind operation_kind NOT NULL,
  label text NOT NULL, category text NOT NULL,
  amount int NOT NULL CHECK (amount > 0),
  happened_on date NOT NULL,
  recorded_by uuid REFERENCES auth.users
);
CREATE TABLE cotisation_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE cotisation_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES cotisation_lists ON DELETE CASCADE,
  member_id uuid REFERENCES members ON DELETE SET NULL,
  first_name text NOT NULL, last_name text NOT NULL, club text NOT NULL DEFAULT '',
  amount int NOT NULL CHECK (amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE cotisation_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id uuid NOT NULL REFERENCES cotisation_lists ON DELETE CASCADE,
  description text NOT NULL,
  amount int NOT NULL CHECK (amount >= 0),
  spent_on date NOT NULL DEFAULT current_date
);
CREATE TABLE reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members,
  season_id uuid NOT NULL REFERENCES seasons,
  channel text NOT NULL DEFAULT 'whatsapp',
  message text, amount_due int,
  sent_at timestamptz NOT NULL DEFAULT now()
);

-- Commandes
CREATE TABLE order_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, description text, image_path text,
  price int NOT NULL CHECK (price >= 0),
  sizes text[] NOT NULL DEFAULT '{}',
  deadline date NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE campaign_costs (  -- à part : jamais visible du public
  campaign_id uuid PRIMARY KEY REFERENCES order_campaigns ON DELETE CASCADE,
  unit_cost int NOT NULL CHECK (unit_cost >= 0)
);
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES order_campaigns,
  first_name text NOT NULL, last_name text NOT NULL, phone text NOT NULL,
  size text NOT NULL, quantity int NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  notes text,
  unit_price int NOT NULL DEFAULT 0, unit_cost int NOT NULL DEFAULT 0,
  status order_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Site public et paramètres
CREATE TABLE site_content (section text PRIMARY KEY, content jsonb NOT NULL DEFAULT '{}');
CREATE TABLE gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_path text NOT NULL, title text NOT NULL, category text NOT NULL,
  position int NOT NULL DEFAULT 0
);
CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, happens_on date NOT NULL,
  description text, image_paths text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  club_name text NOT NULL, currency text NOT NULL DEFAULT 'FCFA',
  email text, phone text,
  wave_holder text, wave_number text, wave_qr_path text
);

-- Fonctions
CREATE FUNCTION has_any_role(VARIADIC roles app_role[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = ANY(roles));
$$;

CREATE FUNCTION set_member_number() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE y text := to_char(current_date, 'YYYY'); n int;
BEGIN
  IF NEW.member_number IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('member_number'));
    SELECT coalesce(max(substring(member_number FROM 5)::int), 0) + 1 INTO n
      FROM members WHERE member_number ~ ('^' || y || '[0-9]+$');
    NEW.member_number := y || lpad(n::text, 4, '0');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER members_number BEFORE INSERT ON members
  FOR EACH ROW EXECUTE FUNCTION set_member_number();

-- Le prix vient de la campagne, jamais du navigateur
CREATE FUNCTION prepare_order() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c order_campaigns;
BEGIN
  SELECT * INTO c FROM order_campaigns WHERE id = NEW.campaign_id;
  IF NOT c.is_active OR c.deadline < current_date THEN
    RAISE EXCEPTION 'Campagne fermée';
  END IF;
  IF NOT NEW.size = ANY(c.sizes) THEN RAISE EXCEPTION 'Taille indisponible'; END IF;
  NEW.unit_price := c.price;
  NEW.unit_cost := coalesce((SELECT unit_cost FROM campaign_costs WHERE campaign_id = c.id), 0);
  NEW.status := 'pending';
  RETURN NEW;
END $$;
CREATE TRIGGER orders_prepare BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION prepare_order();

-- Le coach change le grade, et rien d'autre
CREATE FUNCTION set_grade(_member uuid, _grade text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT coalesce(has_any_role('super_admin','admin','coach'), false) THEN
    RAISE EXCEPTION 'Accès refusé';
  END IF;
  UPDATE members SET grade = _grade WHERE id = _member;
END $$;
REVOKE EXECUTE ON FUNCTION set_grade(uuid, text) FROM PUBLIC, anon;

-- Droits (RLS) : activés partout, rien n'est permis sans politique
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','user_roles','access_requests','members','seasons',
    'board_members','payments','operations','cotisation_lists','cotisation_entries',
    'cotisation_expenses','reminders','order_campaigns','campaign_costs','orders',
    'site_content','gallery_photos','events','settings'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    -- administrateurs : tout, sauf les rôles (traités plus bas)
    IF t <> 'user_roles' THEN
      EXECUTE format($p$CREATE POLICY admin_all ON %I TO authenticated
        USING (has_any_role('super_admin','admin'))
        WITH CHECK (has_any_role('super_admin','admin'))$p$, t);
    END IF;
  END LOOP;
  -- trésorier : écrit les finances et les commandes
  FOREACH t IN ARRAY ARRAY['payments','operations','cotisation_lists','cotisation_entries',
    'cotisation_expenses','reminders','order_campaigns','campaign_costs','orders'] LOOP
    EXECUTE format($p$CREATE POLICY treasurer_all ON %I TO authenticated
      USING (has_any_role('treasurer')) WITH CHECK (has_any_role('treasurer'))$p$, t);
    EXECUTE format($p$CREATE POLICY coach_read ON %I FOR SELECT TO authenticated
      USING (has_any_role('coach'))$p$, t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['members','seasons','board_members'] LOOP
    EXECUTE format($p$CREATE POLICY staff_read ON %I FOR SELECT TO authenticated
      USING (has_any_role('treasurer','coach'))$p$, t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['site_content','gallery_photos'] LOOP
    EXECUTE format('CREATE POLICY public_read ON %I FOR SELECT USING (true)', t);
  END LOOP;
END $$;

CREATE POLICY super_admin_all ON user_roles TO authenticated
  USING (has_any_role('super_admin')) WITH CHECK (has_any_role('super_admin'));
CREATE POLICY admin_roles ON user_roles TO authenticated
  USING (has_any_role('admin') AND role NOT IN ('super_admin','admin'))
  WITH CHECK (has_any_role('admin') AND role NOT IN ('super_admin','admin'));
CREATE POLICY own_role ON user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY own_profile_read ON profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY own_profile_update ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());
-- l'e-mail affiché ne se modifie pas depuis l'application
REVOKE UPDATE ON profiles FROM anon, authenticated;
GRANT UPDATE (first_name, last_name, phone, birth_date, avatar_path) ON profiles TO authenticated;
CREATE POLICY admin_read_roles ON user_roles FOR SELECT TO authenticated
  USING (has_any_role('admin'));
CREATE POLICY own_member ON members FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY logged_read ON seasons FOR SELECT TO authenticated USING (true);
CREATE POLICY logged_read ON settings FOR SELECT TO authenticated USING (true);
CREATE POLICY own_payments ON payments FOR SELECT TO authenticated
  USING (member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY declare_wave ON payments FOR INSERT TO authenticated
  WITH CHECK (status = 'pending' AND method = 'wave' AND proof_path IS NOT NULL
    AND validated_by IS NULL
    AND member_id IN (SELECT id FROM members WHERE user_id = auth.uid()));
CREATE POLICY ask_access ON access_requests FOR INSERT
  WITH CHECK (status = 'pending' AND handled_by IS NULL);
-- campagne expirée visible (message « terminée ») ; le déclencheur refuse la commande
CREATE POLICY open_campaigns ON order_campaigns FOR SELECT USING (is_active);
CREATE POLICY place_order ON orders FOR INSERT WITH CHECK (status = 'pending');

-- Saisies publiques : longueurs limitées
ALTER TABLE orders ADD CONSTRAINT orders_lengths CHECK (
  char_length(first_name) BETWEEN 1 AND 80 AND char_length(last_name) BETWEEN 1 AND 80
  AND char_length(phone) BETWEEN 1 AND 20 AND char_length(coalesce(notes, '')) <= 500);
ALTER TABLE access_requests ADD CONSTRAINT requests_lengths CHECK (
  char_length(first_name) BETWEEN 1 AND 80 AND char_length(last_name) BETWEEN 1 AND 80
  AND char_length(email) <= 254 AND char_length(coalesce(phone, '')) <= 20);

-- Nouveau compte : profil et rôle « member » (jamais lu depuis les métadonnées)
CREATE FUNCTION handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, email, first_name, last_name)
  VALUES (NEW.id, NEW.email, coalesce(NEW.raw_user_meta_data->>'first_name', ''), coalesce(NEW.raw_user_meta_data->>'last_name', ''));
  INSERT INTO user_roles (user_id, role) VALUES (NEW.id, 'member');
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE FUNCTION activate_season(_season uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT coalesce(has_any_role('super_admin','admin'), false) THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  IF NOT EXISTS (SELECT 1 FROM seasons WHERE id = _season) THEN RAISE EXCEPTION 'Saison inconnue'; END IF;
  UPDATE seasons SET is_active = false WHERE is_active;
  UPDATE seasons SET is_active = true WHERE id = _season;
END $$;
REVOKE EXECUTE ON FUNCTION activate_season(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION activate_season(uuid), set_grade(uuid, text) TO authenticated;

-- Fichiers
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('avatars', 'avatars', false, 2000000, ARRAY['image/jpeg','image/png']),
  ('proofs', 'proofs', false, 2000000, ARRAY['image/jpeg','image/png']),
  ('media', 'media', true, 2000000, ARRAY['image/jpeg','image/png']);

-- avatars et preuves : chacun dans un dossier à son identifiant
CREATE POLICY own_files_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('avatars','proofs') AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY own_files_add ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('avatars','proofs') AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY own_avatar_change ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY proofs_finance ON storage.objects TO authenticated
  USING (bucket_id = 'proofs' AND public.has_any_role('super_admin','admin','treasurer'))
  WITH CHECK (bucket_id = 'proofs' AND public.has_any_role('super_admin','admin','treasurer'));
CREATE POLICY proofs_coach ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'proofs' AND public.has_any_role('coach'));
CREATE POLICY media_admin ON storage.objects TO authenticated
  USING (bucket_id = 'media' AND public.has_any_role('super_admin','admin','treasurer'))
  WITH CHECK (bucket_id = 'media' AND public.has_any_role('super_admin','admin','treasurer'));

INSERT INTO settings (club_name) VALUES ('Vovinam Viet Vo Dao Club UGB');

COMMIT;
