import {loadPayrollConfig} from '../../src/player-lifecycle/payroll-config.mjs';
import {inspectPlayersPair,migratePlayersOnClient,playersBlocked} from './players-core.mjs';
import {migratePlaces} from './migrate-places.mjs';
import {migrateGeography} from './migrate-geography.mjs';
import {migrateDomainV2} from './migrate-domain-v2.mjs';
import {migrateCreationDates} from './migrate-creation-dates.mjs';
import {migrateLabReceipts} from './migrate-lab-receipts.mjs';
import {migrateGameSchema} from '../bb-auth-migrate.mjs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {connectionOptions,readCredentials,createDatabase} from '../../src/data-studio/database.mjs';
import {tablesFor,qualificationTables} from './schema-core.mjs';
import {checkStartupPair,migrationBlocked,assertMigrationIdentity} from './sponsors-images-core.mjs';

export async function planPreparation(client,sessionId){
  const {rows}=await client.query("SELECT current_user AS role, btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
  if(rows[0]?.role!=='bb_owner'||rows[0]?.id!==sessionId)throw Error('BB-DATA-002 : preparation non confirmee.');
  const result=await client.query("SELECT datname AS name,pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname IN ('bb','bb_test','bb_spike','bb_spike_test')");
  if(result.rows.some(r=>r.owner!=='bb_owner'))throw Error('BB-DATA-002 : preparation non confirmee.');
  const names=new Set(result.rows.map(r=>r.name));
  if(names.has('bb_spike')||names.has('bb_spike_test'))throw Error('BB-DATA-002 : preparation non confirmee.');
  const roles=await client.query("SELECT rolname FROM pg_roles WHERE rolname IN ('bb_app','bb_test')");
  return {bootstrap:!names.has('bb')||!names.has('bb_test')||roles.rows.length!==2};
}
export function schemaState(database,names){
  const expected=tablesFor(database);
  if(database==='bb'&&qualificationTables.some(n=>names.includes(n)))return 'unexpected';
  return expected.every(n=>names.includes(n))?'ready':'missing';
}
function runScript(name){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[fileURLToPath(new URL(name,import.meta.url))],{windowsHide:true,stdio:['ignore','inherit','inherit'],timeout:120000});
    child.once('error',()=>reject(Error('BB-DATA-002 : preparation non confirmee.')));
    child.once('exit',(code,signal)=>code===0&&!signal?resolve():reject(Error('BB-DATA-002 : preparation non confirmee.')));
  });
}
export async function prepareDataStudio(session,progress=()=>{},cancelled=()=>false){
  let pg;
  try{pg=(await import('pg')).default;}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND')throw Error('BB-DATA-001 : dependances Node.js absentes.');throw e;}
  const secrets=await readCredentials();
  progress('Verification des bases BB');
  const owner=new pg.Client(connectionOptions('owner',secrets));
  let plan;
  try{await owner.connect();plan=await planPreparation(owner,session.id);}finally{await owner.end();}
  if(cancelled())return;
  const factory=database=>new pg.Client({...connectionOptions('owner',secrets),database});
  progress('Verification du contrat sponsors/images');
  await checkStartupPair(factory,session.id,{allowMissing:plan.bootstrap,report:message=>console.log('[BB-DATA] '+message)});
  const playerStates=await inspectPlayersPair(factory,session.id,{allowMissing:plan.bootstrap});
  if(playerStates.some(s=>!['fresh','ready'].includes(s)))throw Error(playersBlocked);
  if(cancelled())return;
  if(plan.bootstrap){progress('Preparation des bases BB');await runScript('./init-db.mjs');}
  if(cancelled())return;
  const inspect=async()=>{
    let missing=false;
    for(const [database,target] of [['bb_test','test'],['bb','app']]){
      const client=new pg.Client({...connectionOptions('owner',secrets),database});
      let state;
      try{
        await client.connect();
        const {rows}=await client.query("SELECT current_database() AS database, current_user AS role, btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
        if(rows[0]?.database!==database||rows[0]?.role!=='bb_owner'||rows[0]?.id!==session.id)throw Error('BB-DATA-002 : preparation non confirmee.');
        const actual=await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
        state=schemaState(database,actual.rows.map(r=>r.table_name));
      }finally{await client.end();}
      if(state==='unexpected')throw Error('BB-DATA-002 : preparation non confirmee.');
      if(state==='missing'){missing=true;continue;}
      const db=await createDatabase(target,{secrets});
      try{
        await db.check();
        const {rows}=await db.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name=ANY($1::text[])",[tablesFor(database)]);
        if(rows.length!==tablesFor(database).length)throw Error('BB-DATA-002 : preparation non confirmee.');
      }finally{await db.close();}
    }
    return missing;
  };
  progress('Verification du schema BB');
  if(await inspect()){
    if(cancelled())return;
    progress('Preparation du schema BB');
    await runScript('./apply-schema.mjs');
    if(await inspect())throw Error('BB-DATA-002 : preparation non confirmee.');
  }
  if(cancelled())return;
  if((await checkStartupPair(factory,session.id,{report:message=>console.log('[BB-DATA] '+message)})).some(s=>s!=='ready'))throw Error(migrationBlocked);
  const testDb=await createDatabase('test',{secrets});
  let receiptReady;
  try{await testDb.check();const {rows}=await testDb.query("SELECT data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='sim_inventory' AND column_name='consumption_receipts'");receiptReady=rows[0]?.data_type==='jsonb'&&rows[0]?.is_nullable==='NO';if(rows.length&&!receiptReady)throw Error('BB-DATA-002 : preparation non confirmee.');}finally{await testDb.close();}
  if(!receiptReady){progress('Migration des recus de consommation bb_test');await migrateLabReceipts(session.id);}
  if(cancelled())return;
  progress('Verification des dates de creation');await migrateCreationDates(session.id);
  if(cancelled())return;
  progress('Migration du vocabulaire métier BB');await migrateDomainV2(session.id);
  if(cancelled())return;
  progress('Preparation du referentiel geographique');await migrateGeography(session.id);
  if(cancelled())return;
  progress('Preparation du referentiel des lieux');await migratePlaces(session.id);
  for(const [i,database] of ['bb_test','bb'].entries())if(playerStates[i]==='fresh'){
    const c=factory(database);try{await c.connect();await migratePlayersOnClient(c,database,session.id);}finally{await c.end();}
  }
  if((await inspectPlayersPair(factory,session.id)).some(s=>s!=='ready'))throw Error(playersBlocked);
  // Do not auto-migrate existing databases; the generator remains blocked until its isolated migration is authorized.
  for(const database of ['bb_test','bb']){
    const c=factory(database);try{await c.connect();const {rows:[state]}=await c.query("SELECT to_regclass('public.player_generation_receipts') IS NOT NULL AS ready");if(!state.ready)progress('GEN : registre absent sur '+database+' ; migration explicite requise pour confirmer les lots');}finally{await c.end();}
  }
  // Data Studio may read only club identifiers and display names, never game secrets.
  for(const [database,role] of [['bb_test','bb_test'],['bb','bb_app']]){
    const c=factory(database);
    try{
      await c.connect();
      const {rows:[state]}=await c.query("SELECT to_regclass('bb_game.clubs') IS NOT NULL AS ready");
      if(state.ready){
        await c.query('GRANT USAGE ON SCHEMA bb_game TO '+role);
        await c.query('GRANT SELECT (id,name) ON bb_game.clubs TO '+role);
      }
    }finally{await c.end();}
  }
  if(cancelled())return;
  progress('Verification de la progression des joueurs');
  const progressionOwner=factory('bb');
  try{
    await progressionOwner.connect();
    await progressionOwner.query('BEGIN');
    await assertMigrationIdentity(progressionOwner,'bb',session.id);
    await progressionOwner.query("SET LOCAL lock_timeout='5s'");
    await progressionOwner.query('SELECT pg_advisory_xact_lock(55433,5)');
    const {rows:[state]}=await progressionOwner.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='players' AND column_name='progression') AS ready");
    if(!state.ready){
      const {rows:[existing]}=await progressionOwner.query('SELECT count(*)::int AS count FROM public.players WHERE xp>=6');
      if(existing.count)throw Error('BB-DATA : joueurs experimentes existants ; historique a verifier avant migration');
      await progressionOwner.query(`ALTER TABLE public.players ADD COLUMN progression jsonb NOT NULL DEFAULT '{"applied":[],"pending":[]}'::jsonb`);
    }
    await progressionOwner.query('COMMIT');
  }catch(error){try{await progressionOwner.query('ROLLBACK');}catch{}throw error;}
  finally{await progressionOwner.end();}
  if(cancelled())return;
  progress('Verification des migrations du jeu BB');
  const gameOwner=new pg.Client(connectionOptions('owner',secrets));
  try{await gameOwner.connect();await migrateGameSchema(gameOwner,secrets,'app');}finally{await gameOwner.end();}
  if(cancelled())return;
  progress('Verification des salaires des joueurs');
  const payrollOwner=factory('bb');
  try{
    await payrollOwner.connect();
    await payrollOwner.query('BEGIN');
    await assertMigrationIdentity(payrollOwner,'bb',session.id);
    await payrollOwner.query("SET LOCAL lock_timeout='5s'");
    await payrollOwner.query('SELECT pg_advisory_xact_lock(55433,5)');
    const payroll=await loadPayrollConfig();
    const {rowCount:regularized}=await payrollOwner.query(
      "UPDATE public.players SET salary=bb_game.expected_payroll_salary(value,reputation,$1,$2),updated_at=clock_timestamp() WHERE status='active' AND club_id IS NOT NULL AND salary IS NULL AND reputation IS NOT NULL",
      [payroll.salaryRatePercent,payroll.maxReputationBonusPercent]);
    await payrollOwner.query('COMMIT');
    if(regularized)progress('Salaires initialises : '+regularized);
  }catch(error){try{await payrollOwner.query('ROLLBACK');}catch{}throw error;}
  finally{await payrollOwner.end();}
  console.log('[BB-DATA] bb : socle de 20 tables attendu accessible');
  console.log('[BB-DATA] bb_test : 31 tables attendues accessibles');
}
