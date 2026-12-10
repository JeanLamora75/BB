-- BB Data Studio DS-DEV02.5. Initial additive schema, executed in a transaction by apply-schema.mjs.
-- No data reset, no seed, no translation text.
CREATE TABLE IF NOT EXISTS public.triggers (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  type text NOT NULL CHECK (type IN ('daily','consume','equip','match_validated')),
  parameters jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(parameters)='object')
);

CREATE TABLE IF NOT EXISTS public.conditions (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  metric text NOT NULL,
  operator text NOT NULL CHECK (operator IN ('eq','ne','lt','lte','gt','gte')),
  value jsonb NOT NULL CHECK (jsonb_typeof(value) IN ('boolean','number','string'))
);

CREATE TABLE IF NOT EXISTS public.resolutions (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  method text NOT NULL CHECK (method IN ('dice','weighted','fixed')),
  dice_sides integer,
  CHECK ((method='dice' AND dice_sides IS NOT NULL AND dice_sides>=2) OR (method<>'dice' AND dice_sides IS NULL))
);

CREATE TABLE IF NOT EXISTS public.outcomes (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  resolution_code text NOT NULL REFERENCES resolutions(code),
  face integer CHECK (face>0),
  weight numeric CHECK (weight>0 AND weight<'Infinity'::numeric),
  sort_order integer NOT NULL CHECK (sort_order>=0),
  UNIQUE(resolution_code,face),
  UNIQUE(resolution_code,sort_order),
  UNIQUE(code,resolution_code),
  CHECK (face IS NULL OR weight IS NULL)
);

CREATE TABLE IF NOT EXISTS public.effects (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  type text NOT NULL CHECK (type IN ('health_delta','health_restore','strength_delta','reputation_delta','treasury_delta')),
  target text NOT NULL CHECK (target IN ('character','team')),
  value integer NOT NULL,
  duration_matches integer CHECK (duration_matches>0),
  parameters jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(parameters)='object'),
  CHECK ((type='treasury_delta' AND target='team') OR (type<>'treasury_delta' AND target='character')),
  CHECK (duration_matches IS NULL OR type='strength_delta')
);

CREATE TABLE IF NOT EXISTS public.outcome_effects (
  outcome_code text NOT NULL REFERENCES outcomes(code),
  effect_code text NOT NULL REFERENCES effects(code),
  sort_order integer NOT NULL CHECK (sort_order>=0),
  PRIMARY KEY(outcome_code,effect_code),
  UNIQUE(outcome_code,sort_order)
);

CREATE TABLE IF NOT EXISTS public.events (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  trigger_code text NOT NULL REFERENCES triggers(code),
  condition_code text REFERENCES conditions(code),
  resolution_code text NOT NULL REFERENCES resolutions(code),
  probability numeric NOT NULL CHECK (probability BETWEEN 0 AND 1),
  cooldown_days integer NOT NULL DEFAULT 0 CHECK (cooldown_days>=0),
  name_key text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sponsors (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  name_key text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.objectives (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  sponsor_code text REFERENCES sponsors(code),
  name_key text NOT NULL,
  metric text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('match','team')),
  reward_policy text NOT NULL CHECK (reward_policy IN ('best_tier','all_tiers'))
);

CREATE TABLE IF NOT EXISTS public.objective_rewards (
  objective_code text NOT NULL REFERENCES objectives(code),
  threshold integer NOT NULL CHECK (threshold>=0),
  effect_code text NOT NULL REFERENCES effects(code),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order>=0),
  PRIMARY KEY(objective_code,threshold,effect_code),
  UNIQUE(objective_code,threshold,sort_order)
);

CREATE TABLE IF NOT EXISTS public.sim_teams (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL UNIQUE,
  treasury integer NOT NULL CHECK (treasury>=0)
);

CREATE TABLE IF NOT EXISTS public.sim_characters (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  team_id bigint NOT NULL REFERENCES sim_teams(id),
  code text NOT NULL UNIQUE,
  health integer NOT NULL CHECK (health BETWEEN 0 AND 100),
  base_strength integer NOT NULL,
  reputation integer NOT NULL,
  active boolean NOT NULL DEFAULT true,
  tavern_accessible boolean NOT NULL DEFAULT true,
  in_match boolean NOT NULL DEFAULT false,
  severely_injured boolean NOT NULL DEFAULT false,
  UNIQUE(id,team_id)
);

CREATE TABLE IF NOT EXISTS public.items (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  name_key text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('consumable','equipment')),
  resolution_code text NOT NULL REFERENCES resolutions(code),
  price integer NOT NULL CHECK (price>=0),
  UNIQUE(code,resolution_code)
);

CREATE TABLE IF NOT EXISTS public.sim_inventory (
  team_id bigint NOT NULL REFERENCES sim_teams(id),
  item_code text NOT NULL REFERENCES items(code),
  quantity integer NOT NULL CHECK (quantity>=0),
  PRIMARY KEY(team_id,item_code)
);

CREATE TABLE IF NOT EXISTS public.sim_item_instances (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  team_id bigint NOT NULL REFERENCES sim_teams(id),
  item_code text NOT NULL,
  resolution_code text NOT NULL,
  initial_outcome_code text,
  equipped_character_id bigint,
  FOREIGN KEY(item_code,resolution_code) REFERENCES items(code,resolution_code),
  FOREIGN KEY(initial_outcome_code,resolution_code) REFERENCES outcomes(code,resolution_code),
  FOREIGN KEY(equipped_character_id,team_id) REFERENCES sim_characters(id,team_id)
);

CREATE TABLE IF NOT EXISTS public.sim_matches (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  team_id bigint NOT NULL REFERENCES sim_teams(id),
  code text NOT NULL UNIQUE,
  validated boolean NOT NULL DEFAULT false,
  UNIQUE(id,team_id)
);

CREATE TABLE IF NOT EXISTS public.sim_match_facts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  match_id bigint NOT NULL REFERENCES sim_matches(id),
  fact_key text NOT NULL,
  metric text NOT NULL,
  amount integer NOT NULL CHECK (amount>0),
  homologated boolean NOT NULL DEFAULT false,
  UNIQUE(match_id,fact_key),
  UNIQUE(id,match_id)
);

CREATE TABLE IF NOT EXISTS public.sim_event_occurrences (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_code text NOT NULL REFERENCES events(code),
  character_id bigint NOT NULL REFERENCES sim_characters(id),
  occurrence_key text NOT NULL UNIQUE,
  occurred_on date NOT NULL,
  outcome_code text REFERENCES outcomes(code),
  applied boolean NOT NULL DEFAULT false,
  CHECK (NOT applied OR outcome_code IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.sim_notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurrence_id bigint NOT NULL UNIQUE REFERENCES sim_event_occurrences(id),
  message_key text NOT NULL,
  read_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.active_effects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  effect_code text NOT NULL REFERENCES effects(code),
  character_id bigint REFERENCES sim_characters(id),
  team_id bigint REFERENCES sim_teams(id),
  occurrence_id bigint REFERENCES sim_event_occurrences(id),
  item_instance_id bigint REFERENCES sim_item_instances(id),
  source_key text NOT NULL,
  applied_value integer NOT NULL,
  remaining_matches integer CHECK (remaining_matches>=0),
  enabled boolean NOT NULL DEFAULT true,
  CHECK (num_nonnulls(character_id,team_id)=1),
  CHECK (num_nonnulls(occurrence_id,item_instance_id)<=1),
  UNIQUE(source_key,effect_code)
);

CREATE TABLE IF NOT EXISTS public.active_objectives (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  objective_code text NOT NULL REFERENCES objectives(code),
  team_id bigint NOT NULL REFERENCES sim_teams(id),
  match_id bigint NOT NULL,
  progress integer NOT NULL DEFAULT 0 CHECK (progress>=0),
  settled boolean NOT NULL DEFAULT false,
  reward_paid integer NOT NULL DEFAULT 0 CHECK (reward_paid>=0),
  FOREIGN KEY(match_id,team_id) REFERENCES sim_matches(id,team_id),
  UNIQUE(objective_code,team_id,match_id),
  UNIQUE(id,match_id),
  CHECK (settled OR reward_paid=0)
);

CREATE TABLE IF NOT EXISTS public.sim_objective_contributions (
  objective_instance_id bigint NOT NULL,
  match_id bigint NOT NULL,
  fact_id bigint NOT NULL,
  PRIMARY KEY(objective_instance_id,fact_id),
  FOREIGN KEY(objective_instance_id,match_id) REFERENCES active_objectives(id,match_id),
  FOREIGN KEY(fact_id,match_id) REFERENCES sim_match_facts(id,match_id)
);
