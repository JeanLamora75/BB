import pg from 'pg';
import { createHmac } from 'node:crypto';
import { connectionOptions } from '../../src/data-studio/database.mjs';
export function gameCredentials(target,secrets) {
  const base=connectionOptions(target,secrets);
  const identity=identities[target];
  return {...base,user:identity.runtime,password:createHmac('sha256',base.password).update('BB APP03 runtime '+target).digest('hex')};
}
export function localGameUrl(target,secrets) {
  const o=gameCredentials(target,secrets);
  return `postgresql://${o.user}:${o.password}@${o.host}:${o.port}/${o.database}`;
}
const identities = Object.freeze({
  app: { database: 'bb', owner: 'bb_owner', runtime: 'bb_game_app' },
  test: { database: 'bb_test', owner: 'bb_owner', runtime: 'bb_game_test_app' },
});

export function connection(target, purpose, url) {
  const identity = identities[target];
  if (!identity || purpose !== 'runtime' || !url) throw Error('Configuration PostgreSQL APP03 manquante');
  const parsed = new URL(url);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname) ||
      decodeURIComponent(parsed.username) !== identity[purpose] ||
      decodeURIComponent(parsed.pathname) !== '/' + identity.database ||
      !parsed.password || parsed.search || parsed.hash) throw Error('Connexion APP03 non autorisée');
  return { identity, options: { connectionString: url, ssl: false, connectionTimeoutMillis: 5000,
    statement_timeout: 15000, idle_in_transaction_session_timeout: 15000, max: 4, application_name: 'BB Game APP03' } };
}

export async function assertIdentity(db, identity, purpose) {
  const { rows: [r] } = await db.query(`SELECT current_user AS role, current_database() AS database,
    rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls,
    EXISTS (SELECT 1 FROM pg_auth_members WHERE member = pg_roles.oid) AS memberships,
    pg_get_userbyid(datdba) AS owner
    FROM pg_roles CROSS JOIN pg_database
    WHERE rolname=current_user AND datname=current_database()`);
  if (!r || r.role !== identity[purpose] || r.database !== identity.database || r.owner !== identity.owner ||
      r.rolsuper || r.rolcreatedb || r.rolcreaterole || r.rolreplication || r.rolbypassrls || r.memberships) {
    throw Error('Identité PostgreSQL APP03 incompatible');
  }
  const { rows } = await db.query(`SELECT datname FROM pg_database
    WHERE datname IN ('bb','bb_test')
      AND datname <> current_database() AND has_database_privilege(current_user, oid, 'CONNECT')`);
  if (rows.length) throw Error('Isolation PostgreSQL APP03 insuffisante');
  if (purpose === 'runtime') {
    const { rows: [rights] } = await db.query(`SELECT
      has_database_privilege(current_user,current_database(),'CREATE') AS db_create,
      has_schema_privilege(current_user,'public','CREATE') AS public_create,
      has_schema_privilege(current_user,'bb_game','CREATE') AS game_create,
      has_table_privilege(current_user,'bb_game.managers','INSERT,UPDATE,DELETE,TRUNCATE') AS manager_write,
      has_table_privilege(current_user,'bb_game.clubs','INSERT,UPDATE,DELETE,TRUNCATE') AS club_write`);
    if (!rights || Object.values(rights).some(Boolean)) throw Error('Privilèges APP03 excessifs');
  }
}

export async function createPool(target, purpose, url) {
  const { identity, options } = connection(target, purpose, url);
  const pool = new pg.Pool(options);
  pool.on('error', () => {});
  try { await assertIdentity(pool, identity, purpose); return { pool, identity }; }
  catch (error) { await pool.end(); throw error; }
}

export async function transaction(pool, fn) {
  const client = await pool.connect();
  let discard = false;
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { discard = true; }
    throw error;
  } finally { client.release(discard); }
}
