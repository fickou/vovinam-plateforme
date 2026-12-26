-- Autorisations explicites de l'API. Les politiques RLS filtrent ensuite les lignes.
BEGIN;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Visiteur : la vitrine, la commande publique et la demande d'accès, rien d'autre
GRANT SELECT ON site_content, gallery_photos, order_campaigns TO anon;
GRANT INSERT ON access_requests, orders TO anon;

-- Connecté
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
REVOKE UPDATE ON profiles FROM authenticated;
GRANT UPDATE (first_name, last_name, phone, birth_date, avatar_path) ON profiles TO authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT EXECUTE ON FUNCTION has_any_role(app_role[]) TO authenticated, service_role;

COMMIT;
