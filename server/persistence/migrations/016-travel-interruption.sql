-- Discover interrupted or already automatic trips; workers must recheck under locks.
CREATE FUNCTION bb_game.list_interrupted_travels(batch_size integer DEFAULT 50)
RETURNS TABLE(account_id uuid,travel_id uuid,version integer)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT m.account_id,t.id,(t.resolution_state->>'version')::integer
 FROM bb_game.club_travels t
 JOIN bb_game.clubs c ON c.id=t.club_id
 JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE t.status='pending_choice' AND t.presentation_mode='immersive'
 AND (t.narrative_state->>'executionMode'='automatic'
 OR (t.narrative_state->>'executionMode'='manual'
 AND (t.narrative_state->>'lastSeenAt')::timestamptz<=statement_timestamp()-interval '30 seconds'))
 ORDER BY (t.narrative_state->>'lastSeenAt')::timestamptz,t.id
 LIMIT greatest(1,least(coalesce(batch_size,50),100))
$$;
REVOKE ALL ON FUNCTION bb_game.list_interrupted_travels(integer) FROM PUBLIC;
