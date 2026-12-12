-- BB Data Studio - DS-G01 / DS-G02 / DS-G03
-- 3 tables, 21 colonnes. Aucun seed et aucune modification des tables existantes.
-- A appliquer sur bb puis bb_test, avec bb_owner, apres verification du cluster
-- et adaptation du controle d'inventaire du lanceur (voir sponsors-images-core.mjs).
-- Script volontairement transactionnel et non destructif : une table deja
-- presente provoque un echec, sans ecraser ni masquer un schema divergent.
BEGIN;
SET LOCAL lock_timeout = '5s';
SELECT pg_advisory_xact_lock(55433, 5);

DO $$
BEGIN
  IF current_database() NOT IN ('bb', 'bb_test')
     OR current_user <> 'bb_owner'
     OR (SELECT pg_get_userbyid(datdba) FROM pg_database
         WHERE datname = current_database()) <> 'bb_owner' THEN
    RAISE EXCEPTION 'BB-GEO: base ou proprietaire non autorise';
  END IF;
END
$$;

CREATE TABLE public.regions (
  id text PRIMARY KEY,
  reference_name text NOT NULL,
  name_key text NOT NULL,
  description_key text,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE public.territories (
  id text PRIMARY KEY,
  region_id text REFERENCES public.regions(id),
  reference_name text,
  name_key text NOT NULL,
  description_key text,
  capital_destination_id text,
  coat_of_arms_file text,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE public.destinations (
  id text PRIMARY KEY,
  territory_id text NOT NULL REFERENCES public.territories(id),
  american_name text NOT NULL,
  name_key text NOT NULL,
  description_key text,
  category text NOT NULL CHECK (category IN ('M', 'V', 'P', 'L')),
  illustration_file text,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (id, territory_id)
);

-- Le rattachement doit appartenir au meme territoire. La capitale est facultative.
ALTER TABLE public.territories
  ADD CONSTRAINT territories_capital_fk
  FOREIGN KEY (capital_destination_id, id)
  REFERENCES public.destinations(id, territory_id);

DO $$
BEGIN
  IF current_database() = 'bb' THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
      public.regions, public.territories, public.destinations TO bb_app;
  ELSE
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
      public.regions, public.territories, public.destinations TO bb_test;
  END IF;
END
$$;

COMMIT;
