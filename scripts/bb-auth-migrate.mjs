import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createPool, transaction } from '../server/persistence/postgres.mjs';
let pool;
try {
  const target = process.argv[2] ?? 'app';
  if (!['app', 'test'].includes(target)) throw Error('Cible invalide');
  const created = await createPool(target, 'owner', process.env.BB_AUTH_MIGRATION_URL);
  pool = created.pool;
  const sql = await readFile(new URL('../server/persistence/migrations/001-auth.sql', import.meta.url), 'utf8');
  const checksum = createHash('sha256').update(sql).digest('hex');
  await transaction(pool, async client => {
    await client.query('SELECT pg_advisory_xact_lock(55433, 3)');
    await client.query('CREATE TABLE IF NOT EXISTS public.bb_game_migrations (version integer PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
    await client.query('REVOKE ALL ON public.bb_game_migrations FROM PUBLIC');
    const { rows } = await client.query('SELECT version,checksum FROM public.bb_game_migrations ORDER BY version');
    if (rows.some(row => row.version !== 1 || row.checksum !== checksum)) throw Error('Historique migration incompatible');
    if (!rows.length) {
      await client.query(sql);
      // Role is a static identifier selected from the fixed targets, never user input.
      await client.query(`GRANT USAGE ON SCHEMA bb_game TO ${created.identity.runtime};
        GRANT SELECT, INSERT, UPDATE, DELETE ON bb_game.accounts, bb_game.sessions, bb_game.password_reset_tokens TO ${created.identity.runtime};
        GRANT SELECT ON bb_game.managers, bb_game.clubs TO ${created.identity.runtime}`);
      await client.query('INSERT INTO public.bb_game_migrations(version,checksum) VALUES (1,$1)',[checksum]);
    }
  });
  console.log('APP03 : migration vérifiée (001).');
} catch { console.error('APP03 : migration non effectuée ; vérifier identité, rôles, base et historique.'); process.exitCode = 1; }
finally { if (pool) await pool.end(); }
