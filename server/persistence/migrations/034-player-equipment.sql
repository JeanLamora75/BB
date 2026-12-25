-- Equipment instances move between club inventory and player equipment.
ALTER TABLE public.players
 ADD COLUMN equipment jsonb NOT NULL DEFAULT '[]'::jsonb,
 ADD CONSTRAINT players_equipment_array CHECK (jsonb_typeof(equipment) = 'array');
-- Transfers and career-end restitution must use controlled transactions.
