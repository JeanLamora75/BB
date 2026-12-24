CREATE FUNCTION public.players_valid_skills(items text[]) RETURNS boolean
LANGUAGE sql IMMUTABLE STRICT SET search_path = pg_catalog
AS $$
 SELECT coalesce(array_ndims(items), 1) = 1
 AND cardinality(items) = (SELECT count(DISTINCT item) FROM unnest(items) AS u(item))
$$;

CREATE FUNCTION public.players_touch() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 IF NEW.id IS DISTINCT FROM OLD.id OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
  RAISE EXCEPTION 'Immutable player identity or creation date' USING ERRCODE = '23514';
 END IF;
 NEW.updated_at := CURRENT_TIMESTAMP;
 RETURN NEW;
END
$$;

CREATE TABLE public.players (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  team_id uuid,
  first_name text NOT NULL,
  race_id text NOT NULL,
  position_id text NOT NULL,
  gender text NOT NULL,
  status text NOT NULL DEFAULT 'active'::text,
  player_type text NOT NULL DEFAULT 'regular'::text,
  last_name text,
  nickname text,
  birthplace_id text,
  profile_id text,
  portrait_path text,
  injury_code text,
  age integer NOT NULL,
  ma integer NOT NULL,
  st integer NOT NULL,
  ag integer NOT NULL,
  av integer NOT NULL,
  value integer NOT NULL,
  height_cm integer,
  weight_kg integer,
  morale integer,
  salary integer,
  xp integer NOT NULL DEFAULT 0,
  progression jsonb NOT NULL DEFAULT '{"applied":[],"pending":[]}'::jsonb,
  reputation integer NOT NULL DEFAULT 0,
  fatigue integer NOT NULL DEFAULT 0,
  niggling_injuries integer NOT NULL DEFAULT 0,
  matches_played integer NOT NULL DEFAULT 0,
  touchdowns integer NOT NULL DEFAULT 0,
  completions integer NOT NULL DEFAULT 0,
  interceptions integer NOT NULL DEFAULT 0,
  casualties integer NOT NULL DEFAULT 0,
  mvp_awards integer NOT NULL DEFAULT 0,
  knockouts integer NOT NULL DEFAULT 0,
  kills integer NOT NULL DEFAULT 0,
  catches integer NOT NULL DEFAULT 0,
  ejections integer NOT NULL DEFAULT 0,
  skills text[] NOT NULL DEFAULT '{}'::text[],
  portrait_config jsonb,
  is_captain boolean NOT NULL DEFAULT false,
  injury_until timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT players_pkey PRIMARY KEY (id),
  CONSTRAINT players_birthplace_fk FOREIGN KEY (birthplace_id) REFERENCES public.destinations(id) ON DELETE RESTRICT,
  CONSTRAINT players_first_name_nonempty CHECK (btrim(first_name) <> ''),
  CONSTRAINT players_race_id_nonempty CHECK (btrim(race_id) <> ''),
  CONSTRAINT players_position_id_nonempty CHECK (btrim(position_id) <> ''),
  CONSTRAINT players_gender_nonempty CHECK (btrim(gender) <> ''),
  CONSTRAINT players_status_nonempty CHECK (btrim(status) <> ''),
  CONSTRAINT players_player_type_nonempty CHECK (btrim(player_type) <> ''),
  CONSTRAINT players_last_name_nonempty CHECK (btrim(last_name) <> ''),
  CONSTRAINT players_nickname_nonempty CHECK (btrim(nickname) <> ''),
  CONSTRAINT players_birthplace_id_nonempty CHECK (btrim(birthplace_id) <> ''),
  CONSTRAINT players_profile_id_nonempty CHECK (btrim(profile_id) <> ''),
  CONSTRAINT players_portrait_path_nonempty CHECK (btrim(portrait_path) <> ''),
  CONSTRAINT players_injury_code_nonempty CHECK (btrim(injury_code) <> ''),
  CONSTRAINT players_age_positive CHECK (age > 0),
  CONSTRAINT players_height_cm_positive CHECK (height_cm > 0),
  CONSTRAINT players_weight_kg_positive CHECK (weight_kg > 0),
  CONSTRAINT players_ma_positive CHECK (ma > 0),
  CONSTRAINT players_st_positive CHECK (st > 0),
  CONSTRAINT players_ag_positive CHECK (ag > 0),
  CONSTRAINT players_av_positive CHECK (av > 0),
  CONSTRAINT players_value_nonnegative CHECK (value >= 0),
  CONSTRAINT players_salary_nonnegative CHECK (salary >= 0),
  CONSTRAINT players_xp_nonnegative CHECK (xp >= 0),
  CONSTRAINT players_reputation_nonnegative CHECK (reputation >= 0),
  CONSTRAINT players_fatigue_nonnegative CHECK (fatigue >= 0),
  CONSTRAINT players_niggling_injuries_nonnegative CHECK (niggling_injuries >= 0),
  CONSTRAINT players_matches_played_nonnegative CHECK (matches_played >= 0),
  CONSTRAINT players_touchdowns_nonnegative CHECK (touchdowns >= 0),
  CONSTRAINT players_completions_nonnegative CHECK (completions >= 0),
  CONSTRAINT players_interceptions_nonnegative CHECK (interceptions >= 0),
  CONSTRAINT players_casualties_nonnegative CHECK (casualties >= 0),
  CONSTRAINT players_mvp_awards_nonnegative CHECK (mvp_awards >= 0),
  CONSTRAINT players_knockouts_nonnegative CHECK (knockouts >= 0),
  CONSTRAINT players_kills_nonnegative CHECK (kills >= 0),
  CONSTRAINT players_catches_nonnegative CHECK (catches >= 0),
  CONSTRAINT players_ejections_nonnegative CHECK (ejections >= 0),
  CONSTRAINT players_status_check CHECK (status IN ('active', 'retired', 'dead')),
  CONSTRAINT players_type_check CHECK (player_type IN ('regular', 'mercenary', 'star_player', 'journeyman')),
  CONSTRAINT players_portrait_object CHECK (jsonb_typeof(portrait_config) = 'object'),
  CONSTRAINT players_captain_team CHECK (NOT is_captain OR team_id IS NOT NULL),
  CONSTRAINT players_skills_check CHECK (public.players_valid_skills(skills))
);
CREATE INDEX players_race_idx ON public.players (race_id);
CREATE INDEX players_position_idx ON public.players (position_id);
CREATE INDEX players_team_idx ON public.players (team_id);
CREATE INDEX players_birthplace_idx ON public.players (birthplace_id);
CREATE INDEX players_skills_idx ON public.players USING gin (skills);
CREATE UNIQUE INDEX players_captain_idx ON public.players (team_id) WHERE is_captain;
CREATE TRIGGER players_touch BEFORE UPDATE ON public.players FOR EACH ROW EXECUTE FUNCTION public.players_touch();
REVOKE ALL ON public.players FROM PUBLIC;
REVOKE ALL ON FUNCTION public.players_valid_skills(text[]), public.players_touch() FROM PUBLIC;
