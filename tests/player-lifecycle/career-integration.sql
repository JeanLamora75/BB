\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE p public.players%ROWTYPE; after_p public.players%ROWTYPE; result jsonb; c uuid; before_lineup jsonb; after_lineup jsonb; mode text;
BEGIN
 IF to_regprocedure('bb_game.end_player_career(uuid,text,timestamptz)') IS NULL THEN RAISE EXCEPTION 'Missing career migration'; END IF;
 IF to_regprocedure('bb_game.settle_payroll(uuid,numeric,numeric,integer)') IS NULL THEN RAISE EXCEPTION 'Missing payroll migration'; END IF;
 IF bb_game.expected_payroll_salary(100000,100,2,50) IS DISTINCT FROM 3000 THEN RAISE EXCEPTION 'Salary calculation incorrect'; END IF;
 IF bb_game.expected_payroll_salary(100000,0,2,50) IS DISTINCT FROM 2000 THEN RAISE EXCEPTION 'Base salary incorrect'; END IF;
 SELECT * INTO p FROM public.players WHERE status='active' AND club_id IS NOT NULL ORDER BY id LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Test requires an active contracted player'; END IF;
 c:=p.club_id;
 SELECT lineup INTO before_lineup FROM bb_game.clubs WHERE id=c;
 BEGIN
  PERFORM bb_game.end_player_career(p.id,'retired',p.updated_at-interval '1 second');
  RAISE EXCEPTION 'Stale revision accepted' USING ERRCODE='ZX001';
 EXCEPTION WHEN OTHERS THEN IF SQLSTATE='ZX001' OR SQLERRM<>'Player revision changed' THEN RAISE; END IF;
 END;
 result:=bb_game.end_player_career(p.id,'retired',p.updated_at);
 SELECT * INTO STRICT after_p FROM public.players WHERE id=p.id;
 IF result->>'changed' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'First career transition not reported'; END IF;
 result:=bb_game.end_player_career(p.id,'retired',after_p.updated_at);
 IF result->>'changed' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'Career replay not idempotent'; END IF;
 IF (SELECT to_jsonb(q) FROM public.players q WHERE q.id=p.id) IS DISTINCT FROM to_jsonb(after_p) THEN RAISE EXCEPTION 'Career replay changed player'; END IF;
 IF after_p.status<>'retired' OR after_p.club_id IS NOT NULL OR after_p.team_id IS NOT NULL OR after_p.is_captain THEN RAISE EXCEPTION 'Career transition incorrect'; END IF;
 IF (to_jsonb(p)-ARRAY['status','club_id','team_id','is_captain','updated_at']) IS DISTINCT FROM (to_jsonb(after_p)-ARRAY['status','club_id','team_id','is_captain','updated_at']) THEN RAISE EXCEPTION 'Historical data changed'; END IF;
 SELECT lineup INTO after_lineup FROM bb_game.clubs WHERE id=c;
 IF before_lineup IS NOT NULL THEN
  FOREACH mode IN ARRAY ARRAY['offensive','defensive'] LOOP
   IF EXISTS(SELECT 1 FROM jsonb_array_elements(after_lineup->mode->'starters') x WHERE x->>'player_id'=p.id::text) OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(after_lineup->mode->'substitutes') x WHERE x=p.id::text) THEN RAISE EXCEPTION 'Player remains in lineup'; END IF;
   IF ((before_lineup->mode)-'starters'-'substitutes') IS DISTINCT FROM ((after_lineup->mode)-'starters'-'substitutes') THEN RAISE EXCEPTION 'Tactics changed'; END IF;
  END LOOP;
 END IF;
 BEGIN
  PERFORM bb_game.end_player_career(p.id,'active',after_p.updated_at);
  RAISE EXCEPTION 'Reactivation accepted' USING ERRCODE='ZX001';
 EXCEPTION WHEN OTHERS THEN IF SQLSTATE='ZX001' OR SQLERRM<>'Invalid career end' THEN RAISE; END IF;
 END;
 BEGIN
  PERFORM bb_game.end_player_career(p.id,'dead',after_p.updated_at);
  RAISE EXCEPTION 'Second career transition accepted' USING ERRCODE='ZX001';
 EXCEPTION WHEN OTHERS THEN IF SQLSTATE='ZX001' OR SQLERRM<>'Player career already ended' THEN RAISE; END IF;
 END;
 IF NOT EXISTS(SELECT 1 FROM public.players WHERE id=p.id AND status='retired' AND club_id IS NULL) THEN RAISE EXCEPTION 'Rejected transition changed player'; END IF;
 RAISE NOTICE 'PASS: forbidden career transitions';
 RAISE NOTICE 'PASS: salary formula, revision guard, career transition, historical data, lineup cleanup';
END $$;
ROLLBACK;
