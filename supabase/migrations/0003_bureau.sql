-- Un membre peut cumuler des postes, et un poste peut avoir plusieurs titulaires.
ALTER TABLE board_members DROP CONSTRAINT IF EXISTS board_members_season_id_position_key;
ALTER TABLE board_members DROP CONSTRAINT IF EXISTS board_members_season_id_member_id_key;
ALTER TABLE board_members DROP CONSTRAINT IF EXISTS board_members_unique_post;
ALTER TABLE board_members ADD CONSTRAINT board_members_unique_post UNIQUE (season_id, member_id, position);
