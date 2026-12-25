CREATE FUNCTION bb_game.guard_pending_event_travel() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE pending jsonb;
BEGIN
 SELECT c.pending_event INTO STRICT pending FROM bb_game.clubs c WHERE c.id=NEW.club_id FOR UPDATE;
 IF pending IS NOT NULL THEN RAISE EXCEPTION 'Pending club event must be completed first'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_pending_event_travel BEFORE INSERT OR UPDATE ON bb_game.club_travels
 FOR EACH ROW EXECUTE FUNCTION bb_game.guard_pending_event_travel();
REVOKE ALL ON FUNCTION bb_game.guard_pending_event_travel() FROM PUBLIC;
