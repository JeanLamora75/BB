-- BB: shared business definitions (11 tables). No seed.
CREATE TABLE IF NOT EXISTS public.triggers (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*$'),
  type text NOT NULL CHECK (type IN ('daily','consume','equip','match_validated','training','travel')),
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
  method text NOT NULL CHECK (method IN ('dice','weighted','fixed','choice')),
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
  name_key text NOT NULL,
  description_key text,
  slogan_key text,
  logo_file text,
  origin_destination_id text,
  reach text,
  CONSTRAINT sponsors_logo_file_check CHECK (logo_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(logo_file) <= 200 AND logo_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'),
  CONSTRAINT sponsors_reach_check CHECK (reach COLLATE "C" ~ '^(local|territorial|regional|interregional|global)$')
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

CREATE TABLE IF NOT EXISTS public.items (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]*
  kind text NOT NULL CHECK (kind IN ('consumable','equipment')),
  resolution_code text NOT NULL REFERENCES resolutions(code),
  price integer NOT NULL CHECK (price>=0),
  UNIQUE(code,resolution_code),
  icon_file text,
  illustration_file text,
  CONSTRAINT items_icon_file_check CHECK (icon_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(icon_file) <= 200 AND icon_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'),
  CONSTRAINT items_illustration_file_check CHECK (illustration_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(illustration_file) <= 200 AND illustration_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]')
);

-- Creation timestamps: existing rows remain NULL; new rows receive the server timestamp.
ALTER TABLE public.triggers DROP CONSTRAINT IF EXISTS triggers_type_check;
ALTER TABLE public.triggers ADD CONSTRAINT triggers_type_check CHECK (type IN ('daily','consume','equip','match_validated','training','travel'));
ALTER TABLE public.triggers ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.triggers ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.conditions ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.conditions ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS next_resolution_code text REFERENCES public.resolutions(code);
ALTER TABLE public.resolutions ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.resolutions ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.effects ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.effects ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
CREATE TABLE IF NOT EXISTS public.event_effects (
  event_code text NOT NULL REFERENCES public.events(code),
  effect_code text NOT NULL REFERENCES public.effects(code),
  phase text NOT NULL CHECK (phase IN ('start','end')),
  sort_order integer NOT NULL CHECK (sort_order >= 0),
  PRIMARY KEY(event_code,phase,effect_code),
  UNIQUE(event_code,phase,sort_order)
);
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.events ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.sponsors ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.sponsors ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.objectives ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.objectives ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.items ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;

-- Generic interactive resolution (VOY-T02), including existing databases.
ALTER TABLE public.resolutions DROP CONSTRAINT IF EXISTS resolutions_method_check;
ALTER TABLE public.resolutions ADD CONSTRAINT resolutions_method_check CHECK (method IN ('dice','weighted','fixed','choice'));
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS name_key text;
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS description_key text;
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS availability_condition_code text REFERENCES public.conditions(code);
),
  name_key text NOT NULL,
  description_key text,
  kind text NOT NULL CHECK (kind IN ('consumable','equipment')),
  resolution_code text NOT NULL REFERENCES resolutions(code),
  price integer NOT NULL CHECK (price>=0),
  UNIQUE(code,resolution_code),
  icon_file text,
  illustration_file text,
  CONSTRAINT items_icon_file_check CHECK (icon_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(icon_file) <= 200 AND icon_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'),
  CONSTRAINT items_illustration_file_check CHECK (illustration_file COLLATE "C" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(illustration_file) <= 200 AND illustration_file COLLATE "C" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]')
);

-- Creation timestamps: existing rows remain NULL; new rows receive the server timestamp.
ALTER TABLE public.triggers DROP CONSTRAINT IF EXISTS triggers_type_check;
ALTER TABLE public.triggers ADD CONSTRAINT triggers_type_check CHECK (type IN ('daily','consume','equip','match_validated','training','travel'));
ALTER TABLE public.triggers ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.triggers ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.conditions ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.conditions ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS next_resolution_code text REFERENCES public.resolutions(code);
ALTER TABLE public.resolutions ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.resolutions ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.effects ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.effects ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
CREATE TABLE IF NOT EXISTS public.event_effects (
  event_code text NOT NULL REFERENCES public.events(code),
  effect_code text NOT NULL REFERENCES public.effects(code),
  phase text NOT NULL CHECK (phase IN ('start','end')),
  sort_order integer NOT NULL CHECK (sort_order >= 0),
  PRIMARY KEY(event_code,phase,effect_code),
  UNIQUE(event_code,phase,sort_order)
);
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.events ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.sponsors ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.sponsors ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.objectives ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.objectives ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS created_at timestamptz;
ALTER TABLE public.items ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;

-- Generic interactive resolution (VOY-T02), including existing databases.
ALTER TABLE public.resolutions DROP CONSTRAINT IF EXISTS resolutions_method_check;
ALTER TABLE public.resolutions ADD CONSTRAINT resolutions_method_check CHECK (method IN ('dice','weighted','fixed','choice'));
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS name_key text;
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS description_key text;
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS availability_condition_code text REFERENCES public.conditions(code);
