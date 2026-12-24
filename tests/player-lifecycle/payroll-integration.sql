\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE cid uuid; pid uuid; total bigint; n integer; r jsonb; actual bigint; m integer; receipt jsonb;
BEGIN
 SELECT c.id,p.id INTO cid,pid FROM bb_game.clubs c JOIN public.players p ON p.club_id=c.id WHERE c.initialized_at IS NOT NULL AND p.status='active' ORDER BY c.id,p.id LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Fixture required: initialized club with active player'; END IF;
 UPDATE public.players SET salary=1000,value=100000,reputation=0,morale=80 WHERE id=pid;
 SELECT sum(salary),count(*) INTO total,n FROM public.players WHERE club_id=cid AND status='active' AND salary IS NOT NULL;
 UPDATE bb_game.clubs SET treasury=0,command_receipts=jsonb_set(command_receipts,ARRAY['payroll'],jsonb_build_object('next_due_at',clock_timestamp()-interval '1 hour')) WHERE id=cid;
 r:=bb_game.settle_payroll(cid,2,50,168);
 IF r->>'paid' IS DISTINCT FROM 'true' OR (r->>'last_amount')::bigint IS DISTINCT FROM total OR (r->>'player_count')::integer IS DISTINCT FROM n THEN RAISE EXCEPTION 'Incorrect payroll result'; END IF;
 SELECT treasury,command_receipts INTO actual,receipt FROM bb_game.clubs WHERE id=cid;
 IF actual IS DISTINCT FROM -total THEN RAISE EXCEPTION 'Incorrect treasury debit'; END IF;
 SELECT morale INTO m FROM public.players WHERE id=pid;
 IF m IS DISTINCT FROM 30 THEN RAISE EXCEPTION 'Incorrect morale: %',m; END IF;
 r:=bb_game.settle_payroll(cid,2,50,168);
 IF r->>'paid' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'Duplicate payment'; END IF;
 IF NOT EXISTS(SELECT 1 FROM bb_game.clubs WHERE id=cid AND treasury=actual AND command_receipts=receipt) THEN RAISE EXCEPTION 'Duplicate payment changed club'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.players WHERE id=pid AND morale=30) THEN RAISE EXCEPTION 'Duplicate payment changed morale'; END IF;
 RAISE NOTICE 'PASS: payroll debit, negative treasury, morale, receipt and duplicate prevention';
END $$;
ROLLBACK;
