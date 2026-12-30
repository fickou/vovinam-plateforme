-- Tests des droits. À lancer après la migration ; tout est annulé à la fin.
-- Une erreur « ÉCHEC » désigne la règle non respectée.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-000000000001', 'membre@test.local'),
  ('00000000-0000-0000-0000-000000000002', 'coach@test.local'),
  ('00000000-0000-0000-0000-000000000003', 'tresorier@test.local'),
  ('00000000-0000-0000-0000-000000000004', 'admin@test.local');
UPDATE user_roles SET role = 'coach' WHERE user_id = '00000000-0000-0000-0000-000000000002';
UPDATE user_roles SET role = 'treasurer' WHERE user_id = '00000000-0000-0000-0000-000000000003';
UPDATE user_roles SET role = 'admin' WHERE user_id = '00000000-0000-0000-0000-000000000004';
INSERT INTO seasons (id, name, start_date, end_date, registration_fee, monthly_fee, annual_total)
  VALUES ('10000000-0000-0000-0000-000000000001', 'test', '2030-12-01', '2031-07-31', 2000, 1000, 10000);
INSERT INTO members (id, user_id, first_name, last_name) VALUES
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Test', 'Un'),
  ('20000000-0000-0000-0000-000000000002', NULL, 'Test', 'Deux');
INSERT INTO payments (member_id, season_id, type, amount, method)
  SELECT id, '10000000-0000-0000-0000-000000000001', 'registration', 2000, 'cash' FROM members WHERE first_name = 'Test';
INSERT INTO order_campaigns (id, title, price, sizes, deadline)
  VALUES ('30000000-0000-0000-0000-000000000001', 'Test', 5000, '{M}', current_date + 10);

-- Visiteur
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
DO $$ BEGIN
  BEGIN
    PERFORM 1 FROM profiles;
    RAISE EXCEPTION 'ÉCHEC : le visiteur lit les profils';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM 1 FROM members;
    RAISE EXCEPTION 'ÉCHEC : le visiteur lit les membres';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM 1 FROM payments;
    RAISE EXCEPTION 'ÉCHEC : le visiteur lit les paiements';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO access_requests (first_name, last_name, email) VALUES ('A', 'B', 'a@test.local');
    RAISE EXCEPTION 'ÉCHEC : le visiteur écrit les demandes en direct';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  INSERT INTO orders (campaign_id, first_name, last_name, phone, size, quantity, unit_price)
    VALUES ('30000000-0000-0000-0000-000000000001', 'A', 'B', '77', 'M', 1, 1);
END $$;
RESET ROLE;
DO $$ BEGIN
  IF (SELECT unit_price FROM orders WHERE campaign_id = '30000000-0000-0000-0000-000000000001') <> 5000 THEN
    RAISE EXCEPTION 'ÉCHEC : le prix vient du navigateur';
  END IF;
END $$;

-- Membre
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
DO $$ BEGIN
  IF (SELECT count(*) FROM payments) <> 1 OR (SELECT count(*) FROM members) <> 1 THEN
    RAISE EXCEPTION 'ÉCHEC : le membre voit les données d''autrui ou pas les siennes';
  END IF;
  UPDATE user_roles SET role = 'super_admin' WHERE user_id = auth.uid();
  IF (SELECT role FROM user_roles WHERE user_id = auth.uid()) <> 'member' THEN
    RAISE EXCEPTION 'ÉCHEC : le membre change son rôle';
  END IF;
  BEGIN
    INSERT INTO payments (member_id, season_id, type, month, amount, method, status)
      VALUES ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'monthly', 12, 1000, 'cash', 'validated');
    RAISE EXCEPTION 'ÉCHEC : le membre valide son paiement';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- Coach : lecture des finances, sans écriture
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
DO $$ BEGIN
  IF (SELECT count(*) FROM payments) <> 2 THEN RAISE EXCEPTION 'ÉCHEC : le coach ne lit pas les paiements'; END IF;
  BEGIN
    INSERT INTO operations (season_id, kind, label, category, amount, happened_on)
      VALUES ('10000000-0000-0000-0000-000000000001', 'expense', 'x', '604', 1, current_date);
    RAISE EXCEPTION 'ÉCHEC : le coach écrit les finances';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

-- Trésorier
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
DO $$ BEGIN
  INSERT INTO operations (season_id, kind, label, category, amount, happened_on)
    VALUES ('10000000-0000-0000-0000-000000000001', 'expense', 'x', '604', 1, current_date);
END $$;

-- Admin : ne nomme pas d'admin
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
DO $$ BEGIN
  BEGIN
    UPDATE user_roles SET role = 'admin' WHERE user_id = '00000000-0000-0000-0000-000000000002';
    RAISE EXCEPTION 'ÉCHEC : un admin nomme un admin';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

RESET ROLE;
SELECT 'Tous les tests sont passés' AS resultat;
ROLLBACK;
