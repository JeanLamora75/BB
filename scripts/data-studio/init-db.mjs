import { diagnose } from './postgres-doctor.mjs';
import { prepareCluster } from './postgres-config.mjs';
import { createPostgresRuntime } from './postgres-runtime.mjs';
import { connectionOptions, readCredentials, createDatabase } from '../../src/data-studio/database.mjs';
import { bootstrap } from './bootstrap-core.mjs';
import { migrateGameSchema } from '../bb-auth-migrate.mjs';
let client;
let stage = "diagnostic";
try {
  const state = await diagnose();
  if (state.blocked || state.cluster !== 'present' || state.binaries !== 'present') throw Error('cluster unavailable');
  stage = "verification du cluster";
  await prepareCluster({verifyOnly:true});
  const session = await createPostgresRuntime().resume();
  const secrets = await readCredentials();
  stage = "connexion avec pg";
  const { Client } = (await import('pg')).default;
  client = new Client(connectionOptions('owner', secrets));
  await client.connect();
  const { rows } = await client.query("SELECT btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id, current_user AS role");
  if (rows[0]?.id !== session.id || rows[0]?.role !== 'bb_owner') throw Error('identity mismatch');
  stage = "migration des noms et preparation des bases";
  await bootstrap(client, secrets);
  stage = "migration APP03";
  for (const target of ["app","test"]) await migrateGameSchema(client,secrets,target);
  stage = "verification des connexions applicatives";
  for (const target of ['app','test']) {
    const db = await createDatabase(target, { secrets });
    try { console.log('[BB-DB]', await db.check()); } finally { await db.close(); }
  }
  console.log('[BB-DB] Bases disponibles.');
} catch (error) {
  const code = /^[A-Z0-9_]{3,30}$/.test(error?.code ?? "") ? ` (${error.code})` : "";
  const safe = ["BB-DB: collision de noms","BB-DB: proprietaire incompatible","BB-DB: connexions actives sur les anciennes bases"].includes(error?.message) ? " : "+error.message : "";
  console.error("[BB-DB] Echec : " + stage + code + safe);
  process.exitCode = 1;
} finally { if (client) await client.end().catch(()=>{process.exitCode=1;}); }
