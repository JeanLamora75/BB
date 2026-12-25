ALTER TABLE bb_game.clubs ADD COLUMN pending_event jsonb,
 ADD CONSTRAINT clubs_pending_event_object CHECK (pending_event IS NULL OR jsonb_typeof(pending_event)='object');

CREATE FUNCTION bb_game.lock_pending_event(owner_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result jsonb;
BEGIN
 SELECT c.pending_event INTO STRICT result
 FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL FOR UPDATE OF c;
 RETURN result;
END $$;

CREATE FUNCTION bb_game.save_pending_event(owner_id uuid, event_id uuid, expected_version integer, next_state jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE current_state jsonb; affected integer;
BEGIN
 current_state:=bb_game.lock_pending_event(owner_id);
 IF event_id IS NULL OR expected_version IS NULL OR expected_version<0 OR expected_version>=2147483647
 THEN RAISE EXCEPTION 'Invalid event version'; END IF;
 IF expected_version=0 THEN
  IF current_state IS NOT NULL OR next_state IS NULL THEN RAISE EXCEPTION 'Event already pending or invalid'; END IF;
 ELSE
  IF current_state IS NULL OR current_state->>'id' IS DISTINCT FROM event_id::text
  OR current_state->>'version' IS DISTINCT FROM expected_version::text THEN RAISE EXCEPTION 'Stale event state'; END IF;
 END IF;
 IF next_state IS NOT NULL AND (
  jsonb_typeof(next_state) IS DISTINCT FROM 'object'
  OR next_state->>'id' IS DISTINCT FROM event_id::text
  OR next_state->>'version' IS DISTINCT FROM (expected_version+1)::text
  OR jsonb_typeof(next_state->'configuration') IS DISTINCT FROM 'object'
  OR jsonb_typeof(next_state->'resolution') IS DISTINCT FROM 'object'
  OR coalesce(next_state->>'origin','')=''
 ) THEN RAISE EXCEPTION 'Invalid event state'; END IF;
 UPDATE bb_game.clubs c SET pending_event=next_state
 FROM bb_game.managers m WHERE m.id=c.manager_id AND m.account_id=owner_id AND c.initialized_at IS NOT NULL;
 GET DIAGNOSTICS affected=ROW_COUNT;
 IF affected<>1 THEN RAISE EXCEPTION 'Club unavailable'; END IF;
END $$;
REVOKE ALL ON FUNCTION bb_game.lock_pending_event(uuid),bb_game.save_pending_event(uuid,uuid,integer,jsonb) FROM PUBLIC;
