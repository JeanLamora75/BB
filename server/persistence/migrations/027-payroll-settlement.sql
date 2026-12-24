-- Payroll is server-only until its scheduler boundary is wired.
CREATE FUNCTION bb_game.settle_payroll(p_club uuid,p_rate numeric,p_bonus numeric,p_hours integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 c bb_game.clubs%ROWTYPE;
 p record;
 receipt jsonb;
 due_at timestamptz;
 paid_at timestamptz;
 next_at timestamptz;
 expected numeric;
 total bigint:=0;
 player_count integer:=0;
BEGIN
 IF p_club IS NULL OR p_rate IS NULL OR p_rate NOT BETWEEN 0 AND 100
 OR p_bonus IS NULL OR p_bonus NOT BETWEEN 0 AND 100
 OR p_hours IS NULL OR p_hours<1 THEN RAISE EXCEPTION 'Invalid payroll parameters'; END IF;
 SELECT * INTO c FROM bb_game.clubs WHERE id=p_club AND initialized_at IS NOT NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Initialized club missing'; END IF;
 paid_at:=clock_timestamp();
 receipt:=c.command_receipts->'payroll';
 IF receipt IS NOT NULL AND (jsonb_typeof(receipt) IS DISTINCT FROM 'object' OR receipt->>'next_due_at' IS NULL) THEN
  RAISE EXCEPTION 'Invalid payroll receipt';
 END IF;
 due_at:=COALESCE((receipt->>'next_due_at')::timestamptz,c.initialized_at+make_interval(hours=>p_hours));
 IF paid_at<due_at THEN
  RETURN jsonb_build_object('paid',false,'next_due_at',due_at);
 END IF;
 FOR p IN SELECT id,salary,value,reputation,morale FROM public.players
  WHERE club_id=c.id AND status='active' AND salary IS NOT NULL ORDER BY id FOR UPDATE
 LOOP
  expected:=round(p.value::numeric*p_rate/100*(1+p.reputation::numeric*p_bonus/10000));
  IF expected>0 AND p.morale IS NOT NULL THEN
   UPDATE public.players SET morale=greatest(0,least(100,p.morale+round(100*(p.salary::numeric-expected)/expected)))::integer,
    updated_at=paid_at WHERE id=p.id;
  END IF;
  total:=total+p.salary;
  player_count:=player_count+1;
 END LOOP;
 next_at:=paid_at+make_interval(hours=>p_hours);
 receipt:=jsonb_build_object('last_paid_at',paid_at,'next_due_at',next_at,'last_amount',total);
 UPDATE bb_game.clubs SET treasury=treasury-total,
  command_receipts=jsonb_set(command_receipts,ARRAY['payroll'],receipt)
 WHERE id=c.id;
 RETURN receipt||jsonb_build_object('paid',true,'player_count',player_count);
END $$;
REVOKE ALL ON FUNCTION bb_game.settle_payroll(uuid,numeric,numeric,integer) FROM PUBLIC;
