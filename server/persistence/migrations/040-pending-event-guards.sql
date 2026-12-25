CREATE FUNCTION bb_game.guard_pending_event_club() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF OLD.pending_event IS NOT NULL AND (
 NEW.treasury IS DISTINCT FROM OLD.treasury OR
 NEW.current_destination_id IS DISTINCT FROM OLD.current_destination_id
 ) THEN RAISE EXCEPTION 'Pending club event must be completed first'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_pending_event_club BEFORE UPDATE ON bb_game.clubs
 FOR EACH ROW EXECUTE FUNCTION bb_game.guard_pending_event_club();

CREATE FUNCTION bb_game.guard_pending_event_player() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE old_club uuid; new_club uuid; locked record;
BEGIN
 IF TG_OP<>'INSERT' THEN old_club:=OLD.club_id; END IF;
 IF TG_OP<>'DELETE' THEN new_club:=NEW.club_id; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.club_id IS NOT DISTINCT FROM OLD.club_id AND NEW.team_id IS NOT DISTINCT FROM OLD.team_id
  AND NEW.status IS NOT DISTINCT FROM OLD.status AND NEW.morale IS NOT DISTINCT FROM OLD.morale
  AND NEW.fatigue IS NOT DISTINCT FROM OLD.fatigue THEN RETURN NEW; END IF;
 END IF;
 FOR locked IN SELECT id,pending_event FROM bb_game.clubs WHERE id=old_club OR id=new_club ORDER BY id FOR UPDATE LOOP
  IF locked.pending_event IS NOT NULL THEN RAISE EXCEPTION 'Pending club event must be completed first'; END IF;
 END LOOP;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_pending_event_player BEFORE INSERT OR UPDATE OR DELETE ON public.players
 FOR EACH ROW EXECUTE FUNCTION bb_game.guard_pending_event_player();
REVOKE ALL ON FUNCTION bb_game.guard_pending_event_club(),bb_game.guard_pending_event_player() FROM PUBLIC;
