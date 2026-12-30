-- Teste les limites et les contrôles serveur. Tout est annulé à la fin.
BEGIN;
INSERT INTO order_campaigns (id, title, price, sizes, deadline)
  VALUES ('40000000-0000-0000-0000-000000000001', 'Test limites', 5000, '{M}', current_date + 5);
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
DO $$
DECLARE i int;
BEGIN
  FOR i IN 1..5 LOOP
    INSERT INTO orders (campaign_id, first_name, last_name, phone, size, quantity, created_at)
      VALUES ('40000000-0000-0000-0000-000000000001', 'A', 'B', '000-test', 'M', 1, '2000-01-01');
  END LOOP;
  BEGIN
    INSERT INTO orders (campaign_id, first_name, last_name, phone, size, quantity)
      VALUES ('40000000-0000-0000-0000-000000000001', 'A', 'B', '000-test', 'M', 1);
    RAISE EXCEPTION USING ERRCODE = 'assert_failure', MESSAGE = 'ÉCHEC : pas de limite de commandes';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  BEGIN
    INSERT INTO orders (campaign_id, first_name, last_name, phone, size, quantity)
      VALUES ('40000000-0000-0000-0000-000000000001', 'A', 'B', '111-test', 'M', 500);
    RAISE EXCEPTION 'ÉCHEC : quantité excessive acceptée';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO access_requests (first_name, last_name, email) VALUES ('A', 'B', 'pas-un-email');
    RAISE EXCEPTION 'ÉCHEC : demande déposée sans passer par la fonction';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SELECT 'Limites vérifiées' AS resultat;
ROLLBACK;
