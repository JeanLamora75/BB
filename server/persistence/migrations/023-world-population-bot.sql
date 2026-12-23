-- Dedicated BOT-only creation boundary; no new tables or broad club write grants.
CREATE FUNCTION bb_game.create_population_bot(d jsonb, request_hash text) RETURNS uuid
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
 INSERT INTO public.players(id,team_id,first_name,race_id,position_id,gender,status,player_type,last_name,nickname,birthplace_id,profile_id,portrait_path,injury_code,age,ma,st,ag,av,value,height_cm,weight_kg,morale,salary,xp,reputation,fatigue,niggling_injuries,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,knockouts,kills,catches,ejections,skills,portrait_config,is_captain,injury_until,club_id)
 SELECT p.id,p.team_id,p.first_name,p.race_id,p.position_id,p.gender,p.status,p.player_type,p.last_name,p.nickname,p.birthplace_id,p.profile_id,p.portrait_path,p.injury_code,p.age,p.ma,p.st,p.ag,p.av,p.value,p.height_cm,p.weight_kg,p.morale,p.salary,p.xp,p.reputation,p.fatigue,p.niggling_injuries,p.matches_played,p.touchdowns,p.completions,p.interceptions,p.casualties,p.mvp_awards,p.knockouts,p.kills,p.catches,p.ejections,p.skills,p.portrait_config,p.is_captain,p.injury_until,cid
 FROM jsonb_populate_recordset(NULL::public.players,d->'players') p;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>(cfg->>'size')::integer THEN RAISE EXCEPTION 'Incomplete BOT'; END IF;
 UPDATE bb_game.clubs SET initialized_at=now() WHERE id=cid;
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION bb_game.create_population_bot(jsonb,text) FROM PUBLIC;
