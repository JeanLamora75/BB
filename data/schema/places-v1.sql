CREATE TABLE public.place_types (
 code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{0,79}$'),
 name_key text NOT NULL,
 description_key text,
 family text NOT NULL CHECK (family IN ('sport','consumption','commerce','care','appearance')),
 parameter_schema jsonb NOT NULL CHECK (jsonb_typeof(parameter_schema)='object'),
 created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE public.place_templates (
 code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{0,79}$'),
 place_type_code text NOT NULL REFERENCES public.place_types(code),
 name_key text NOT NULL,
 description_key text,
 parameters jsonb NOT NULL CHECK (jsonb_typeof(parameters)='object'),
 created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(code,place_type_code)
);
CREATE TABLE public.places (
 id text PRIMARY KEY CHECK (id ~ '^[a-z][a-z0-9_]{0,79}$'),
 destination_id text NOT NULL REFERENCES public.destinations(id),
 place_type_code text NOT NULL REFERENCES public.place_types(code),
 template_code text,
 name_key text NOT NULL,
 description_key text,
 illustration_file text CHECK (illustration_file ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(illustration_file)<=200),
 parameters jsonb NOT NULL CHECK (jsonb_typeof(parameters)='object'),
 created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(template_code,place_type_code) REFERENCES public.place_templates(code,place_type_code)
);
CREATE TABLE public.place_items (
 id text PRIMARY KEY,
 place_id text REFERENCES public.places(id) ON DELETE CASCADE,
 template_code text REFERENCES public.place_templates(code) ON DELETE CASCADE,
 item_code text NOT NULL REFERENCES public.items(code),
 selection_weight integer NOT NULL DEFAULT 1 CHECK(selection_weight>0),
 price_modifier numeric NOT NULL DEFAULT 0 CHECK(price_modifier>=-100 AND price_modifier<'Infinity'::numeric),
 created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK ((place_id IS NULL) <> (template_code IS NULL)),
 UNIQUE(place_id,item_code),
 UNIQUE(template_code,item_code)
);
CREATE TABLE public.place_events (
 id text PRIMARY KEY,
 place_id text REFERENCES public.places(id) ON DELETE CASCADE,
 template_code text REFERENCES public.place_templates(code) ON DELETE CASCADE,
 event_code text NOT NULL REFERENCES public.events(code),
 context_code text NOT NULL CHECK(context_code IN ('pitch','match_start','kickoff','eat','drink','stock_refresh','purchase','treatment','cure','restoration','customize')),
 selection_mode text NOT NULL CHECK(selection_mode IN ('always','weighted','independent')),
 selection_weight integer,
 probability_override numeric,
 created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK ((place_id IS NULL) <> (template_code IS NULL)),
 CHECK ((selection_mode='weighted' AND selection_weight IS NOT NULL AND selection_weight>0) OR (selection_mode<>'weighted' AND selection_weight IS NULL)),
 CHECK (probability_override IS NULL OR (selection_mode='independent' AND probability_override BETWEEN 0 AND 100)),
 UNIQUE(place_id,event_code,context_code),
 UNIQUE(template_code,event_code,context_code)
);
CREATE INDEX places_destination_idx ON public.places(destination_id);
CREATE INDEX places_template_idx ON public.places(template_code,place_type_code);
CREATE INDEX place_items_item_idx ON public.place_items(item_code);
CREATE INDEX place_events_event_idx ON public.place_events(event_code);
DO $$ BEGIN
 IF current_database()='bb' THEN
  GRANT SELECT ON public.place_types TO bb_app;
  GRANT SELECT,INSERT,UPDATE,DELETE ON public.place_templates,public.places,public.place_items,public.place_events TO bb_app;
 ELSE
  GRANT SELECT ON public.place_types TO bb_test;
  GRANT SELECT,INSERT,UPDATE,DELETE ON public.place_templates,public.places,public.place_items,public.place_events TO bb_test;
 END IF;
END $$;
