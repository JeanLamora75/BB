-- Requires the existing geography and player migrations. No historical row is rewritten.
ALTER TABLE bb_game.clubs ADD COLUMN short_name text,
 ADD COLUMN race_id text CHECK (race_id IN ('human','elf','dwarf','orc')),
 ADD COLUMN home_destination_id text REFERENCES public.destinations(id) ON DELETE RESTRICT,
 ADD COLUMN current_destination_id text REFERENCES public.destinations(id) ON DELETE RESTRICT,
 ADD COLUMN banner_config jsonb, ADD COLUMN primary_color text, ADD COLUMN secondary_color text,
 ADD COLUMN treasury integer CHECK (treasury>=0), ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.players ADD COLUMN club_id uuid CONSTRAINT players_club_fk REFERENCES bb_game.clubs(id) ON DELETE RESTRICT;
CREATE INDEX players_club_idx ON public.players(club_id);
CREATE TABLE bb_game.club_initializations (
 id uuid PRIMARY KEY, account_id uuid NOT NULL UNIQUE REFERENCES bb_game.accounts(id) ON DELETE RESTRICT,
 manager_name text NOT NULL CHECK (length(btrim(manager_name)) BETWEEN 1 AND 100), race_id text NOT NULL CHECK (race_id IN ('human','elf','dwarf','orc')),
 destination_id text NOT NULL REFERENCES public.destinations(id) ON DELETE RESTRICT,
 config jsonb NOT NULL, composition jsonb NOT NULL, identity jsonb NOT NULL,
 draft jsonb, proofs jsonb NOT NULL DEFAULT '{}', state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','generating','failed','completed')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz, diagnostic text
);
-- No additional direct write grants on accounts/managers/clubs or players.
-- The runtime invokes this single-purpose operation using the session-derived account.
CREATE FUNCTION bb_game.complete_club_initialization(owner_id uuid) RETURNS uuid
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
 INSERT INTO public.players(id,team_id,first_name,race_id,position_id,gender,status,player_type,last_name,nickname,birthplace_id,profile_id,portrait_path,injury_code,age,ma,st,ag,av,value,height_cm,weight_kg,morale,salary,xp,reputation,fatigue,niggling_injuries,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,knockouts,kills,catches,ejections,skills,portrait_config,is_captain,injury_until,club_id)
 SELECT p.id,p.team_id,p.first_name,p.race_id,p.position_id,p.gender,p.status,p.player_type,p.last_name,p.nickname,p.birthplace_id,p.profile_id,p.portrait_path,p.injury_code,p.age,p.ma,p.st,p.ag,p.av,p.value,p.height_cm,p.weight_kg,p.morale,p.salary,p.xp,p.reputation,p.fatigue,p.niggling_injuries,p.matches_played,p.touchdowns,p.completions,p.interceptions,p.casualties,p.mvp_awards,p.knockouts,p.kills,p.catches,p.ejections,p.skills,p.portrait_config,p.is_captain,p.injury_until,cid
 FROM jsonb_populate_recordset(NULL::public.players,j.draft->'players') p;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>16 OR (SELECT count(*) FROM public.players WHERE club_id=cid)<>16 THEN RAISE EXCEPTION 'Incomplete club'; END IF;
 UPDATE bb_game.clubs SET initialized_at=now() WHERE id=cid;
 UPDATE bb_game.club_initializations SET state='completed',completed_at=now(),updated_at=now(),diagnostic=NULL WHERE account_id=owner_id;
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION bb_game.complete_club_initialization(uuid) FROM PUBLIC;
