-- Publie les changements des tables pour la mise à jour en direct. Les droits RLS s'appliquent.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','user_roles','access_requests','members','seasons','board_members','payments',
    'operations','cotisation_lists','cotisation_entries','cotisation_expenses','reminders','order_campaigns',
    'campaign_costs','orders','site_content','gallery_photos','events','settings'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;
