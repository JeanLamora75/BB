-- CLUB04: additive singleton. Seeded once by the migration runner.
CREATE TABLE bb_game.club_initialization_config (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 parameters jsonb NOT NULL CHECK (jsonb_typeof(parameters) = 'object'),
 modified_at timestamptz NOT NULL DEFAULT now(),
 modified_by text
);
ALTER TABLE bb_game.accounts ADD COLUMN last_login_at timestamptz, ADD COLUMN last_activity_at timestamptz;
