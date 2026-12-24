\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE p public.players%ROWTYPE; account uuid; cid uuid; before_club jsonb; target text;
BEGIN
 SELECT cl.id,m.account_id INTO cid,account FROM bb_game.clubs cl JOIN bb_game.managers m ON m.id=cl.manager_id WHERE cl.initialized_at IS NOT NULL ORDER BY cl.id LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Fixture required: initialized human club'; END IF;
 SELECT * INTO p FROM public.players WHERE status='active' AND club_id IS NULL AND team_id IS NULL ORDER BY id LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Fixture required: free active player'; END IF;
 SELECT to_jsonb(cl) INTO before_club FROM bb_game.clubs cl WHERE id=cid;
 FOREACH target IN ARRAY ARRAY['retired','dead'] LOOP
  BEGIN
   PERFORM bb_game.end_player_career(p.id,target,p.updated_at);
   BEGIN
    PERFORM bb_game.settle_recruitment(account,p.id,p.race_id,p.value,2,50);
    RAISE EXCEPTION 'Ended career recruited' USING ERRCODE='ZX001';
   EXCEPTION WHEN OTHERS THEN
    IF SQLERRM<>'Offre indisponible' THEN RAISE; END IF;
   END;
   IF NOT EXISTS(SELECT 1 FROM public.players WHERE id=p.id AND status=target AND club_id IS NULL AND team_id IS NULL) THEN RAISE EXCEPTION 'Ended player changed'; END IF;
   IF NOT EXISTS(SELECT 1 FROM bb_game.clubs cl WHERE id=cid AND to_jsonb(cl)=before_club) THEN RAISE EXCEPTION 'Rejected purchase changed club'; END IF;
   RAISE EXCEPTION 'Reset fixture' USING ERRCODE='ZX002';
  EXCEPTION WHEN SQLSTATE 'ZX002' THEN NULL;
  END;
 END LOOP;
 RAISE NOTICE 'PASS: retired and dead players cannot be purchased; no club mutation';
END $$;
ROLLBACK;
