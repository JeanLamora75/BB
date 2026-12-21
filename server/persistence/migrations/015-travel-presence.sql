-- Presence metadata is updated under the same club/travel locks as settlement.
CREATE FUNCTION bb_game.refresh_travel_presence(owner_id uuid, travel_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE pending jsonb; narrative jsonb; seen timestamptz; observed timestamptz; next_state jsonb;
BEGIN
 pending:=bb_game.lock_pending_travel(owner_id);
 IF pending IS NULL OR (pending->>'id')::uuid IS DISTINCT FROM travel_id
 OR pending->>'presentation_mode' IS DISTINCT FROM 'immersive' THEN RETURN NULL; END IF;
 narrative:=pending->'resolution_state'->'narrative';
 IF narrative->>'executionMode' IS DISTINCT FROM 'manual'
 OR narrative->>'status' IS NULL OR narrative->>'status'='COMPLETED' THEN RETURN NULL; END IF;
 seen:=(narrative->>'lastSeenAt')::timestamptz;
 observed:=clock_timestamp();
 IF seen IS NULL OR observed<seen OR observed-seen>=interval '30 seconds' THEN RETURN NULL; END IF;
 narrative:=jsonb_set(narrative,'{lastSeenAt}',to_jsonb(observed));
 next_state:=jsonb_set(pending->'resolution_state','{narrative}',narrative);
 UPDATE bb_game.club_travels SET resolution_state=next_state WHERE id=travel_id;
 RETURN narrative;
END $$;
REVOKE ALL ON FUNCTION bb_game.refresh_travel_presence(uuid,uuid) FROM PUBLIC;
