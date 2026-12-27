-- NOUVEAU projet uniquement. Efface les données d'essai, puis prépare l'import.
-- Les comptes, les rôles, les paramètres et le contenu du site sont conservés.
BEGIN;
TRUNCATE payments, operations, reminders, board_members, cotisation_entries, cotisation_expenses, cotisation_lists,
  orders, campaign_costs, order_campaigns, gallery_photos, members, seasons CASCADE;
ALTER TABLE orders DISABLE TRIGGER orders_prepare;
UPDATE storage.buckets SET file_size_limit = 10485760, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']
  WHERE id IN ('proofs','media');
COMMIT;
