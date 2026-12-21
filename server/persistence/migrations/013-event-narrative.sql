-- Event Modal V1, lot 01: additive persistence, inactive for historical travels.
-- Existing resolution_state retains the authoritative command version.
ALTER TABLE bb_game.club_travels
 ADD COLUMN presentation_mode text NOT NULL DEFAULT 'legacy'
  CHECK (presentation_mode IN ('legacy','immersive')),
 ADD COLUMN narrative_state jsonb,
 ADD CONSTRAINT club_travels_narrative_mode CHECK (
  (presentation_mode='legacy' AND narrative_state IS NULL)
  OR (presentation_mode='immersive' AND narrative_state IS NOT NULL
   AND jsonb_typeof(narrative_state)='object'
   AND COALESCE(narrative_state->>'status' IN ('OPENING','RESOLVING','NARRATIVE','CHOICE','FINALIZING','COMPLETED'),false)
   AND COALESCE(narrative_state->>'executionMode' IN ('manual','automatic'),false))
 );
-- No new runtime grants or command paths in this foundation lot.
