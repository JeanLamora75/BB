CREATE FUNCTION bb_game.list_recruitment_obligations(expected_race text) RETURNS TABLE(club_id uuid, command_id text, player_id text, account_id text)
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT c.id, e.key, e.value->'result'->>'playerId', m.account_id::text
 FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 CROSS JOIN LATERAL jsonb_each(c.command_receipts) e
 WHERE e.value->'result'->'replacement'->>'raceId'=expected_race
 AND e.value->'result'->'replacement'->>'quantity'='1'
 AND e.value->'result'->'replacement'->>'commandId'=e.key
 AND e.value->'result'->'replacement'->>'accountId'=m.account_id::text
 AND e.value->'result'->>'clubId'=c.id::text
 ORDER BY c.id,e.key;
$$;
REVOKE ALL ON FUNCTION bb_game.list_recruitment_obligations(text) FROM PUBLIC;
