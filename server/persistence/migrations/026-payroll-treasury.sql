-- DEC-04.2: payroll may make club treasury negative.
ALTER TABLE bb_game.clubs DROP CONSTRAINT IF EXISTS clubs_treasury_check;
