\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE r text; f text; runtime_count integer:=0;
BEGIN
 IF NOT has_function_privilege('bb_app','bb_game.end_player_career(uuid,text,timestamptz)','EXECUTE') THEN RAISE EXCEPTION 'Studio career command permission missing'; END IF;
 FOREACH f IN ARRAY ARRAY['bb_game.end_player_career(uuid,text,timestamptz)','bb_game.settle_payroll(uuid,numeric,numeric,integer)','bb_game.settle_recruitment(uuid,uuid,text,integer,numeric,numeric)'] LOOP
  IF EXISTS(SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=to_regprocedure(f) AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'PUBLIC execute granted: %',f; END IF;
 END LOOP;
 FOR r IN SELECT rolname FROM pg_roles WHERE rolcanlogin AND NOT rolsuper AND rolname NOT IN ('bb_owner','bb_app','bb_test') AND has_function_privilege(oid,'bb_game.settle_payroll(uuid,numeric,numeric,integer)','EXECUTE') LOOP
  runtime_count:=runtime_count+1;
  FOREACH f IN ARRAY ARRAY['nickname','gender','portrait_path','portrait_config','progression','value','knockouts','kills','catches','ejections','niggling_injuries','injury_code'] LOOP
   IF NOT has_column_privilege(r,'public.players',f,'SELECT') THEN RAISE EXCEPTION 'Hall of Fame read permission missing: %.%',r,f; END IF;
  END LOOP;
  IF NOT has_function_privilege(r,'bb_game.settle_recruitment(uuid,uuid,text,integer,numeric,numeric)','EXECUTE') THEN RAISE EXCEPTION 'Recruitment permission missing for %',r; END IF;
  IF has_function_privilege(r,'bb_game.end_player_career(uuid,text,timestamptz)','EXECUTE') THEN RAISE EXCEPTION 'Unexpected career command permission for %',r; END IF;
  IF has_column_privilege(r,'public.players','status','UPDATE') THEN RAISE EXCEPTION 'Direct player status update allowed for %',r; END IF;
 END LOOP;
 IF runtime_count=0 THEN RAISE EXCEPTION 'No non-owner payroll runtime role found'; END IF;
 FOR r IN SELECT 'bb_app' UNION SELECT rolname FROM pg_roles WHERE rolcanlogin AND NOT rolsuper AND rolname NOT IN ('bb_owner','bb_app','bb_test') AND has_function_privilege(oid,'bb_game.settle_payroll(uuid,numeric,numeric,integer)','EXECUTE') LOOP
  IF has_column_privilege(r,'bb_game.clubs','treasury','UPDATE') OR has_column_privilege(r,'bb_game.clubs','command_receipts','UPDATE') THEN RAISE EXCEPTION 'Direct club financial update allowed for %',r; END IF;
 END LOOP;
 IF has_column_privilege('bb_app','public.players','status','UPDATE') THEN RAISE WARNING 'Studio role can directly update status; application guard is not a database permission boundary'; END IF;
 RAISE NOTICE 'PASS: checked command privileges and financial write restrictions (% runtime roles)',runtime_count;
END $$;
ROLLBACK;
