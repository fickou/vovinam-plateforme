-- Les événements saisis dans le CMS s'affichent désormais sur la vitrine.
BEGIN;
DROP POLICY IF EXISTS public_read ON events;
CREATE POLICY public_read ON events FOR SELECT USING (true);
GRANT SELECT ON events TO anon;
COMMIT;
