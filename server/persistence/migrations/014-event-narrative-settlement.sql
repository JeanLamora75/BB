-- Keep narrative persistence inside the existing settlement transaction.
-- No additional runtime privileges: the existing security-definer functions
-- write resolution_state and the trigger projects its narrative component.
CREATE FUNCTION bb_game.project_travel_narrative() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.configuration_snapshot IS DISTINCT FROM OLD.configuration_snapshot
 THEN RAISE EXCEPTION 'Travel configuration is immutable'; END IF;
 IF NEW.configuration_snapshot->>'presentationMode'='immersive' THEN
  NEW.presentation_mode:='immersive';
  NEW.narrative_state:=NEW.resolution_state->'narrative';
  IF NEW.narrative_state IS NULL OR jsonb_typeof(NEW.narrative_state) IS DISTINCT FROM 'object'
  THEN RAISE EXCEPTION 'Missing travel narrative'; END IF;
  IF (NEW.status='completed') IS DISTINCT FROM (NEW.narrative_state->>'status'='COMPLETED')
  THEN RAISE EXCEPTION 'Travel narrative status mismatch'; END IF;
 ELSE
  NEW.presentation_mode:='legacy';
  NEW.narrative_state:=NULL;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER project_travel_narrative
 BEFORE INSERT OR UPDATE OF resolution_state,configuration_snapshot,status
 ON bb_game.club_travels FOR EACH ROW EXECUTE FUNCTION bb_game.project_travel_narrative();
REVOKE ALL ON FUNCTION bb_game.project_travel_narrative() FROM PUBLIC;
