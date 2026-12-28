-- Formulaires publics : débit limité, date imposée par le serveur, e-mail vérifié.
BEGIN;

CREATE OR REPLACE FUNCTION limit_public_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- le staff et les imports (service_role) ne sont pas limités
  IF coalesce(auth.role(), '') NOT IN ('anon', 'authenticated')
     OR coalesce(has_any_role('super_admin', 'admin', 'treasurer'), false) THEN
    RETURN NEW;
  END IF;
  NEW.created_at := now();
  PERFORM pg_advisory_xact_lock(hashtext(TG_TABLE_NAME));
  IF TG_TABLE_NAME = 'orders' THEN
    IF (SELECT count(*) FROM orders WHERE phone = NEW.phone AND created_at > now() - interval '1 hour') >= 5
       OR (SELECT count(*) FROM orders WHERE created_at > now() - interval '1 hour') >= 100 THEN
      RAISE EXCEPTION 'Trop de commandes en peu de temps. Réessayez plus tard.';
    END IF;
  ELSE
    IF EXISTS (SELECT 1 FROM access_requests WHERE lower(email) = lower(NEW.email) AND status = 'pending')
       OR (SELECT count(*) FROM access_requests WHERE created_at > now() - interval '1 hour') >= 20 THEN
      RAISE EXCEPTION 'Demande déjà enregistrée ou trop de demandes. Réessayez plus tard.';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS orders_limit ON orders;
CREATE TRIGGER orders_limit BEFORE INSERT ON orders FOR EACH ROW EXECUTE FUNCTION limit_public_insert();
DROP TRIGGER IF EXISTS requests_limit ON access_requests;
CREATE TRIGGER requests_limit BEFORE INSERT ON access_requests FOR EACH ROW EXECUTE FUNCTION limit_public_insert();

ALTER TABLE access_requests DROP CONSTRAINT IF EXISTS requests_email_format;
ALTER TABLE access_requests ADD CONSTRAINT requests_email_format
  CHECK (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$') NOT VALID;

COMMIT;
