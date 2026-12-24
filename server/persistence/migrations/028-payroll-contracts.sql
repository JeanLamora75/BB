CREATE FUNCTION bb_game.expected_payroll_salary(v integer,r integer,rate numeric,bonus numeric) RETURNS integer LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$ BEGIN
 IF rate IS NULL OR bonus IS NULL OR rate NOT BETWEEN 0 AND 100 OR bonus NOT BETWEEN 0 AND 100 THEN RAISE EXCEPTION 'Invalid salary parameters'; END IF;
 RETURN round(v::numeric*rate/100*(1+r::numeric*bonus/10000))::integer;
END $$;
REVOKE ALL ON FUNCTION bb_game.expected_payroll_salary(integer,integer,numeric,numeric) FROM PUBLIC;
CREATE FUNCTION bb_game.complete_club_initialization(owner_id uuid, rate numeric, bonus numeric) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE j bb_game.club_initializations%ROWTYPE; cid uuid; mid uuid; n integer;
BEGIN
 SELECT * INTO STRICT j FROM bb_game.club_initializations WHERE account_id=owner_id FOR UPDATE;
 cid := (j.identity->>'clubId')::uuid; mid := (j.identity->>'managerId')::uuid;
 IF j.state='completed' THEN RETURN cid; END IF;
 IF j.state<>'generating' OR j.draft IS NULL OR jsonb_array_length(j.draft->'players') IS DISTINCT FROM 16 OR (j.config->>'size')::integer IS DISTINCT FROM 16 THEN RAISE EXCEPTION 'Incomplete club'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.destinations WHERE id=j.destination_id AND category='P') THEN RAISE EXCEPTION 'Invalid village'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(j.draft->'players') p WHERE p->>'race_id' IS DISTINCT FROM j.race_id OR p->>'gender' IS DISTINCT FROM 'male' OR p->'portrait_config'->'generation'->>'mode' IS DISTINCT FROM 'production' OR NOT (j.proofs ? (p->>'id'))) THEN RAISE EXCEPTION 'Incomplete roster'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(j.composition) AS keys(pos) WHERE (SELECT count(*) FROM jsonb_array_elements(j.draft->'players') p WHERE p->>'position_id'=pos) IS DISTINCT FROM (j.composition->>pos)::bigint)
 OR EXISTS(SELECT 1 FROM jsonb_array_elements(j.draft->'players') p WHERE NOT(j.composition ? (p->>'position_id'))) THEN RAISE EXCEPTION 'Invalid composition'; END IF;
 INSERT INTO bb_game.managers(id,account_id,name) VALUES(mid,owner_id,j.manager_name);
 INSERT INTO bb_game.clubs(id,manager_id,name,short_name,race_id,home_destination_id,current_destination_id,banner_config,primary_color,secondary_color,treasury)
 VALUES(cid,mid,j.identity->>'name',j.identity->>'shortName',j.race_id,j.destination_id,j.destination_id,j.identity->'bannerConfig',j.identity->>'primaryColor',j.identity->>'secondaryColor',(j.config->'resources'->>'treasury')::integer);
 INSERT INTO public.players(id,team_id,first_name,race_id,position_id,gender,status,player_type,last_name,nickname,birthplace_id,profile_id,portrait_path,injury_code,age,ma,st,ag,av,value,height_cm,weight_kg,morale,salary,xp,reputation,fatigue,niggling_injuries,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,knockouts,kills,catches,ejections,skills,portrait_config,is_captain,injury_until,club_id,progression)
 SELECT p.id,p.team_id,p.first_name,p.race_id,p.position_id,p.gender,p.status,p.player_type,p.last_name,p.nickname,p.birthplace_id,p.profile_id,p.portrait_path,p.injury_code,p.age,p.ma,p.st,p.ag,p.av,p.value,p.height_cm,p.weight_kg,p.morale,COALESCE(p.salary,bb_game.expected_payroll_salary(p.value,p.reputation,rate,bonus)),p.xp,p.reputation,p.fatigue,p.niggling_injuries,p.matches_played,p.touchdowns,p.completions,p.interceptions,p.casualties,p.mvp_awards,p.knockouts,p.kills,p.catches,p.ejections,p.skills,p.portrait_config,p.is_captain,p.injury_until,cid,COALESCE(p.progression,'{"applied":[],"pending":[]}'::jsonb)
 FROM jsonb_populate_recordset(NULL::public.players,j.draft->'players') p;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>16 OR (SELECT count(*) FROM public.players WHERE club_id=cid)<>16 THEN RAISE EXCEPTION 'Incomplete club'; END IF;
 UPDATE bb_game.clubs SET initialized_at=now() WHERE id=cid;
 UPDATE bb_game.club_initializations SET state='completed',completed_at=now(),updated_at=now(),diagnostic=NULL WHERE account_id=owner_id;
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION bb_game.complete_club_initialization(uuid,numeric,numeric) FROM PUBLIC;

CREATE FUNCTION bb_game.create_population_bot(d jsonb, request_hash text, rate numeric, bonus numeric) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE cid uuid := (d->>'clubId')::uuid; cfg jsonb; race text := d->>'race'; n integer; old bb_game.clubs%ROWTYPE;
BEGIN
 PERFORM pg_advisory_xact_lock(55433,403);
 PERFORM pg_advisory_xact_lock(55433,402);
 SELECT * INTO old FROM bb_game.clubs WHERE id=cid;
 IF FOUND THEN
  IF old.manager_id IS NULL AND old.command_receipts->'population'->>'request_hash'=request_hash THEN RETURN cid; END IF;
  RAISE EXCEPTION 'Club identifier conflict';
 END IF;
 SELECT parameters INTO STRICT cfg FROM bb_game.club_initialization_config WHERE singleton=true FOR SHARE;
 IF request_hash IS NULL OR request_hash !~ '^[0-9a-f]{64}$' OR d->'managerId' IS DISTINCT FROM 'null'::jsonb
 OR NOT coalesce((cfg->'races') ? race,false) OR jsonb_array_length(d->'players') IS DISTINCT FROM (cfg->>'size')::integer
 OR nullif(btrim(d->>'name'),'') IS NULL OR d->>'homeDestinationId' IS DISTINCT FROM d->>'currentDestinationId'
 OR (d->>'treasury')::integer IS DISTINCT FROM (cfg->'resources'->>'treasury')::integer THEN RAISE EXCEPTION 'Invalid BOT'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(d->'players') p WHERE p->>'race_id' IS DISTINCT FROM race OR p->>'gender' IS DISTINCT FROM 'male' OR p->'portrait_config'->'generation'->>'mode' IS DISTINCT FROM 'production' OR NOT coalesce((d->'proofs') ? (p->>'id'),false) OR NOT coalesce((cfg->'races'->race) ? (p->>'position_id'),false)) THEN RAISE EXCEPTION 'Invalid BOT roster'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each(cfg->'races'->race) AS limits(pos,rule) WHERE (SELECT count(*) FROM jsonb_array_elements(d->'players') p WHERE p->>'position_id'=pos) NOT BETWEEN (rule->>'min')::integer AND (rule->>'max')::integer) THEN RAISE EXCEPTION 'Invalid BOT composition'; END IF;
 INSERT INTO bb_game.clubs(id,manager_id,name,short_name,race_id,home_destination_id,current_destination_id,banner_config,primary_color,secondary_color,treasury,command_receipts)
 VALUES(cid,NULL,d->>'name',d->>'shortName',race,d->>'homeDestinationId',d->>'currentDestinationId',d->'bannerConfig',d->>'primaryColor',d->>'secondaryColor',(d->>'treasury')::integer,jsonb_build_object('population',jsonb_build_object('request_hash',request_hash,'created_at',clock_timestamp())));
 INSERT INTO public.players(id,team_id,first_name,race_id,position_id,gender,status,player_type,last_name,nickname,birthplace_id,profile_id,portrait_path,injury_code,age,ma,st,ag,av,value,height_cm,weight_kg,morale,salary,xp,reputation,fatigue,niggling_injuries,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,knockouts,kills,catches,ejections,skills,portrait_config,is_captain,injury_until,club_id,progression)
 SELECT p.id,p.team_id,p.first_name,p.race_id,p.position_id,p.gender,p.status,p.player_type,p.last_name,p.nickname,p.birthplace_id,p.profile_id,p.portrait_path,p.injury_code,p.age,p.ma,p.st,p.ag,p.av,p.value,p.height_cm,p.weight_kg,p.morale,COALESCE(p.salary,bb_game.expected_payroll_salary(p.value,p.reputation,rate,bonus)),p.xp,p.reputation,p.fatigue,p.niggling_injuries,p.matches_played,p.touchdowns,p.completions,p.interceptions,p.casualties,p.mvp_awards,p.knockouts,p.kills,p.catches,p.ejections,p.skills,p.portrait_config,p.is_captain,p.injury_until,cid,COALESCE(p.progression,'{"applied":[],"pending":[]}'::jsonb)
 FROM jsonb_populate_recordset(NULL::public.players,d->'players') p;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>(cfg->>'size')::integer THEN RAISE EXCEPTION 'Incomplete BOT'; END IF;
 UPDATE bb_game.clubs SET initialized_at=now() WHERE id=cid;
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION bb_game.create_population_bot(jsonb,text,numeric,numeric) FROM PUBLIC;

CREATE FUNCTION bb_game.settle_recruitment(owner_id uuid, player_id uuid, expected_race text, expected_price integer, rate numeric, bonus numeric) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE c bb_game.clubs%ROWTYPE; p public.players%ROWTYPE; roster_count integer;
BEGIN
 SELECT cl.* INTO c FROM bb_game.clubs cl JOIN bb_game.managers m ON m.id=cl.manager_id
 WHERE m.account_id=owner_id AND cl.initialized_at IS NOT NULL FOR UPDATE OF cl;
 IF NOT FOUND THEN RAISE EXCEPTION 'Club introuvable'; END IF;
 SELECT * INTO p FROM public.players WHERE id=player_id FOR UPDATE;
 IF NOT FOUND OR p.club_id IS NOT NULL OR p.team_id IS NOT NULL THEN RAISE EXCEPTION 'Offre indisponible'; END IF;
 IF p.race_id IS DISTINCT FROM expected_race OR c.race_id IS DISTINCT FROM expected_race THEN RAISE EXCEPTION 'Race incompatible'; END IF;
 IF expected_price IS NULL OR expected_price<0 OR p.value IS DISTINCT FROM expected_price THEN RAISE EXCEPTION 'Prix modifie'; END IF;
 SELECT count(*) INTO roster_count FROM public.players WHERE club_id=c.id;
 IF roster_count>=20 THEN RAISE EXCEPTION 'Effectif maximal atteint'; END IF;
 IF c.treasury IS NULL OR c.treasury<expected_price THEN RAISE EXCEPTION 'Tresorerie insuffisante'; END IF;
 UPDATE public.players SET club_id=c.id,salary=COALESCE(salary,bb_game.expected_payroll_salary(value,reputation,rate,bonus)),updated_at=clock_timestamp() WHERE id=player_id RETURNING * INTO p;
 UPDATE bb_game.clubs SET treasury=treasury-expected_price WHERE id=c.id;
 RETURN jsonb_build_object('playerId',p.id,'clubId',c.id,'raceId',p.race_id,'price',expected_price,'salary',p.salary,'treasury',c.treasury-expected_price,'rosterCount',roster_count+1);
END $$;
REVOKE ALL ON FUNCTION bb_game.settle_recruitment(uuid,uuid,text,integer,numeric,numeric) FROM PUBLIC;

DROP FUNCTION bb_game.complete_club_initialization(uuid);
DROP FUNCTION bb_game.create_population_bot(jsonb,text);
DROP FUNCTION bb_game.settle_recruitment(uuid,uuid,text,integer);
