-- NOUVEAU projet : à exécuter après l'import, même s'il a échoué.
BEGIN;
ALTER TABLE orders ENABLE TRIGGER orders_prepare;
UPDATE storage.buckets SET file_size_limit = 2000000, allowed_mime_types = ARRAY['image/jpeg','image/png']
  WHERE id IN ('proofs','media');
COMMIT;
