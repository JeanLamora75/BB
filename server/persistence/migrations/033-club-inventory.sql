-- Shared club inventory; existing clubs start empty.
ALTER TABLE bb_game.clubs
 ADD COLUMN inventory jsonb NOT NULL DEFAULT '{"consumables":{},"equipment":[]}'::jsonb,
 ADD CONSTRAINT clubs_inventory_shape CHECK (
  jsonb_typeof(inventory) = 'object'
  AND inventory ? 'consumables' AND inventory ? 'equipment'
  AND jsonb_typeof(inventory->'consumables') = 'object'
  AND jsonb_typeof(inventory->'equipment') = 'array'
 );
-- No direct write grants: inventory mutations must use controlled transactions.
