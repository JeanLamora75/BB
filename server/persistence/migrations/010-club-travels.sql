-- VOY-T04: persistent travel lifecycle; no runtime write grants at this stage.
CREATE TABLE bb_game.club_travels (
 id uuid PRIMARY KEY,
 club_id uuid NOT NULL REFERENCES bb_game.clubs(id) ON DELETE RESTRICT,
 origin_destination_id text NOT NULL REFERENCES public.destinations(id) ON DELETE RESTRICT,
 destination_id text NOT NULL REFERENCES public.destinations(id) ON DELETE RESTRICT,
 event_code text NOT NULL,
 status text NOT NULL CHECK (status IN ('pending_choice','completed')),
 configuration_snapshot jsonb NOT NULL CHECK (jsonb_typeof(configuration_snapshot)='object'),
 resolution_state jsonb NOT NULL CHECK (jsonb_typeof(resolution_state)='object'),
 result jsonb CHECK (result IS NULL OR jsonb_typeof(result)='object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 completed_at timestamptz,
 CONSTRAINT club_travels_distinct_destinations CHECK (origin_destination_id<>destination_id),
 CONSTRAINT club_travels_lifecycle CHECK (
  (status='pending_choice' AND completed_at IS NULL AND result IS NULL)
  OR (status='completed' AND completed_at IS NOT NULL AND result IS NOT NULL)
 ),
 CONSTRAINT club_travels_completion_order CHECK (completed_at IS NULL OR completed_at>=created_at)
);
CREATE UNIQUE INDEX club_travels_one_pending_idx ON bb_game.club_travels(club_id) WHERE status='pending_choice';
CREATE INDEX club_travels_history_idx ON bb_game.club_travels(club_id,created_at DESC);
REVOKE ALL ON bb_game.club_travels FROM PUBLIC;
