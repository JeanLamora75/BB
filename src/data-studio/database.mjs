import { withTransaction } from './transaction.mjs';
import { readFile, lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { distribution, runtimePaths } from '../../scripts/data-studio/postgres-contract.mjs';

const targets = Object.freeze({ owner: ['bb_owner', 'postgres'], app: ['bb_app', distribution.database], test: ['bb_test', distribution.testDatabase] });
export function connectionOptions(target, secrets) {
  if (!Object.hasOwn(targets, target)) throw Error('BB-DB: cible inconnue');
  const [user, database] = targets[target];
  const password = secrets?.[user];
  if (typeof password !== 'string' || !/^[a-f0-9]{64}$/.test(password)) throw Error('BB-DB: identifiants invalides');
  return { host: distribution.host, port: distribution.port, user, database, password, ssl: false, connectionTimeoutMillis: 5000, query_timeout: 15000, application_name: 'BB Data Studio' };
}
export async function readCredentials(root = runtimePaths().config) {
  const dir = await lstat(root);
  if (!dir.isDirectory() || dir.isSymbolicLink()) throw Error('BB-DB: repertoire identifiants invalide');
  const path = join(root, 'credentials.json');
  const s = await lstat(path);
  if (!s.isFile() || s.isSymbolicLink() || s.nlink !== 1) throw Error('BB-DB: fichier identifiants invalide');
  return JSON.parse(await readFile(path, 'utf8'));
}
export async function createDatabase(target, { secrets, Pool } = {}) {
  if (target !== 'app' && target !== 'test') throw Error('BB-DB: cible applicative requise');
  const options = connectionOptions(target, secrets ?? await readCredentials());
  const Driver = Pool ?? (await import('pg')).default.Pool;
  const pool = new Driver({ ...options, max: 4, idleTimeoutMillis: 10000 });
  // Idle connection failures must not crash the process or leak connection details.
  pool.on('error', () => {});
  return Object.freeze({
    async connect(){return pool.connect();},
    async query(sql, values = []) { return pool.query(sql, values); },
    async check() {
      const other = target === 'app' ? distribution.testDatabase : distribution.database;
      const { rows } = await pool.query("SELECT current_user AS role, current_database() AS database, has_database_privilege(current_user,$1,'CONNECT') AS foreign_access", [other]);
      if (rows[0]?.role !== options.user || rows[0]?.database !== options.database || rows[0]?.foreign_access !== false) throw Error('BB-DB: identite de connexion incorrecte');
      return { role: options.user, database: options.database };
    },
    async acquirePopulationLock(){
      const client=await pool.connect();let released=false;
      try{const {rows}=await client.query('SELECT pg_try_advisory_lock(55433,404) AS acquired');if(!rows[0].acquired)throw Object.assign(Error('Une validation de peuplement est déjà en cours'),{status:409});}
      catch(e){client.release(true);throw e;}
      return async()=>{if(released)return;released=true;try{await client.query('SELECT pg_advisory_unlock(55433,404)');client.release();}catch{client.release(true);}};
    },
    transaction: fn => withTransaction(pool, fn),
    close: () => pool.end()
  });
}
