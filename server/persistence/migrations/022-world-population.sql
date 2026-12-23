-- POP: a club without a manager is a BOT. Existing clubs are unchanged.
ALTER TABLE bb_game.clubs ALTER COLUMN manager_id DROP NOT NULL;
