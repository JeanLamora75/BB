import { readFile } from 'node:fs/promises';
import { diagnose } from './postgres-doctor.mjs';
import { prepareCluster } from './postgres-config.mjs';
import { createPostgresRuntime } from './postgres-runtime.mjs';
import { connectionOptions, readCredentials, createDatabase } from '../../src/data-studio/database.mjs';
import { applySchema, tablesFor } from './schema-core.mjs';
import {checkStartupPair,migrationBlocked} from './sponsors-images-core.mjs';
let stage='diagnostic';
try {
  const state=await diagnose();
  if(state.blocked||state.cluster!=='present'||state.binaries!=='present')throw Error('cluster unavailable');
  await prepareCluster({verifyOnly:true});
  const session=await createPostgresRuntime().resume();
  const secrets=await readCredentials();
  const {Client}=(await import('pg')).default;
  const factory=database=>new Client({...connectionOptions('owner',secrets),database});
  await checkStartupPair(factory,session.id);
  const sql=await readFile(new URL('../../data/schema/schema.sql',import.meta.url),'utf8');
  const qualificationSql=await readFile(new URL('../../data/schema/qualification.sql',import.meta.url),'utf8');
  for(const [database,role,target] of [['bb_test','bb_test','test'],['bb','bb_app','app']]){
    stage=database;
    const client=new Client({...connectionOptions('owner',secrets),database});
    try{await client.connect();const removed=await applySchema(client,sql,database,role,session.id,database==='bb_test'?qualificationSql:'');if(database==='bb')console.log('[BB-SCHEMA] bb : '+removed+' tables de qualification vides retirees');}finally{await client.end();}
    const tableNames=tablesFor(database);
    const db=await createDatabase(target,{secrets});
    try{
      await db.check();
      const {rows}=await db.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name=ANY($1::text[])",[tableNames]);
      if(rows.length!==tableNames.length)throw Error('missing tables');
      console.log('[BB-SCHEMA] '+database+' : '+rows.length+' tables accessibles');
    }finally{await db.close();}
  }
  if((await checkStartupPair(factory,session.id)).some(s=>s!=='ready'))throw Error(migrationBlocked);
  console.log('[BB-SCHEMA] Schema disponible.');
}catch(e){console.error('[BB-SCHEMA] Echec : '+stage+ ([migrationBlocked,'BB-SCHEMA: donnees de simulation presentes dans bb','BB-SCHEMA: structure de qualification inattendue'].includes(e?.message)?' : '+e.message:'')+(/^[A-Z0-9_]{3,30}$/.test(e?.code??'')?' ('+e.code+')':''));process.exitCode=1;}
