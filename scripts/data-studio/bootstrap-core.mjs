import { migrateDatabaseNames } from './database-migration.mjs';
const pairs = [['bb_app', 'bb'], ['bb_test', 'bb_test']];
// Called only after authenticated identity verification of the local BB cluster.
export async function bootstrap(client, secrets) {
  for (const [role] of pairs) if (!/^[a-f0-9]{64}$/.test(secrets?.[role] ?? '')) throw Error('BB-DB: identifiants invalides');
  // Only this bootstrap session handles role passwords. Do not log its SQL statements.
  await client.query("SET log_statement = 'none'; SET log_min_error_statement = 'panic'; SET log_min_duration_statement = -1; SET log_min_duration_sample = -1; SET log_transaction_sample_rate = 0; SET log_duration = off");
  await client.query('SELECT pg_advisory_lock(55433, 2)');
  try {
    await migrateDatabaseNames(client);
    for (const [role, db] of pairs) {
      const { rows: roles } = await client.query('SELECT rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolbypassrls FROM pg_roles WHERE rolname=$1', [role]);
      if (!roles.length) await client.query(`CREATE ROLE ${role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${secrets[role]}'`);
      else if (!roles[0].rolcanlogin || ['rolsuper','rolcreatedb','rolcreaterole','rolreplication','rolbypassrls'].some(k => roles[0][k])) throw Error('BB-DB: role existant incompatible');
      const { rows: memberships } = await client.query('SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.member WHERE r.rolname=$1', [role]);
      if (memberships.length) throw Error('BB-DB: appartenances de role inattendues');
      const { rows: databases } = await client.query('SELECT pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=$1', [db]);
      if (!databases.length) await client.query(`CREATE DATABASE ${db} OWNER bb_owner`);
      else if (databases[0].owner !== 'bb_owner') throw Error('BB-DB: proprietaire incompatible');
      await client.query(`REVOKE ALL ON DATABASE ${db} FROM PUBLIC`);
      await client.query(`GRANT CONNECT ON DATABASE ${db} TO ${role}`);
    }
  } finally { await client.query('SELECT pg_advisory_unlock(55433, 2)'); }
}
