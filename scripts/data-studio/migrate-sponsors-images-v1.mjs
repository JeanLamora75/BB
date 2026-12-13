import {placeTables,inventory as placeInventory} from '../../src/data-studio/services/places-core.mjs';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {tablesFor} from './schema-core.mjs';
import {geographyTables,geographyInventory} from './geography-core.mjs';
import {assertMigrationIdentity,inspectSponsorsImages,migrateSponsorsImagesOnClient,migrationBlocked} from './sponsors-images-core.mjs';

export async function inspectMigrationPair(sessionId,clientFactory,report=()=>{}){
 const states=[];
 for(const database of ['bb_test','bb']){
  const c=clientFactory(database);
  try{
   report(database+' : connexion et identité');
   await c.connect();await assertMigrationIdentity(c,database,sessionId);
   const state=await inspectSponsorsImages(c,database,report);
   const {rows}=await c.query("SELECT c.relname AS name,c.relkind AS kind,pg_get_userbyid(c.relowner)='bb_owner' AS owned FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','f','v','m') ORDER BY c.relname");
   const names=rows.map(r=>r.name);const expected=[...tablesFor(database),...(names.includes('players')?['players']:[]),...(geographyInventory(names)==='complete'?geographyTables:[]),...(placeInventory(names)==='complete'?placeTables:[])];
   const details={database,state,expected:expected.length,actual:rows.length,missing:expected.filter(n=>!rows.some(r=>r.name===n&&r.kind==='r'&&r.owned)),unexpected:rows.filter(r=>!expected.includes(r.name)).length};
   report(database+' : '+state+' ; relations '+details.actual+'/'+details.expected+' ; manquantes/non conformes : '+(details.missing.join(', ')||'aucune')+' ; inattendues : '+details.unexpected);
   states.push(details);
  }finally{await c.end();}
 }
 return states;
}

export async function migrateSponsorsImages(sessionId,clientFactory,report=()=>{}){
 const states=await inspectMigrationPair(sessionId,clientFactory,report);
 if(states.some(s=>!['legacy','ready','fresh'].includes(s.state)))throw Error(migrationBlocked);
 const results=[];
 for(const {database,state} of states){
  // A database with no public relations is initialized by the regular launcher, never by this migration.
  if(state==='fresh'){results.push({database,state:'fresh — initialisation par le lanceur'});continue;}
  const c=clientFactory(database);
  try{report(database+' : transaction de migration');await c.connect();results.push({database,state:await migrateSponsorsImagesOnClient(c,database,sessionId)});}
  finally{await c.end();}
 }
 return results;
}

const safeErrors=new Set(['unsupported platform','port unavailable','existing instance not running','uncertain status','unsafe runtime directory','unsafe runtime file','invalid cluster manifest','local cluster identity mismatch','cluster system identifier unavailable','authenticated identity probe failed','server identity mismatch','startup unconfirmed','pg_ctl operation failed or timed out','pg_ctl execution failed','interrupted preparation','BB-DB: identifiants invalides','BB-DB: repertoire identifiants invalide','BB-DB: fichier identifiants invalide']);
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 let stage='Arguments';
 const report=message=>{stage=message;console.log('[BB-DATA] '+message);};
 try{
  const args=process.argv.slice(2).join(' '),diagnostic=args==='--check';
  if(!diagnostic){
   if(args!=='--apply-after-backup'||!process.stdin.isTTY)throw Error(migrationBlocked);
   const io=createInterface({input:process.stdin,output:process.stdout});
   let answer;
   try{answer=await io.question('DS-FIX02 : sauvegarde froide recente, restauration verifiee et Go explicite obtenus ? Tapez MIGRER BB : ');}finally{io.close();}
   if(answer.trim()!=='MIGRER BB')throw Error(migrationBlocked);
  }
  report(diagnostic?'Diagnostic sans migration':'Verification du cluster');
  const runtime=createPostgresRuntime(report);
  const session=await runtime.start();
  try{
   if(!diagnostic&&!session.owned){report('PostgreSQL deja actif : fermer Data Studio et arreter normalement son lanceur');throw Error(migrationBlocked);}
   report('Connexion proprietaire');
   const secrets=await readCredentials(),{Client}=(await import('pg')).default;
   const factory=database=>new Client({...connectionOptions('owner',secrets),database});
   if(diagnostic){
    const states=await inspectMigrationPair(session.id,factory,report);
    console.log('[BB-DATA] Diagnostic termine, aucun DDL ni migration.');
    if(states.some(s=>s.state==='incompatible'))process.exitCode=1;
   }else{
    const results=await migrateSponsorsImages(session.id,factory,report);
    for(const r of results)console.log('[BB-DATA] '+r.database+' : '+r.state);
   }
  }finally{
   if(session.owned){const previousStage=stage;try{await runtime.stop();stage=previousStage;}catch(e){stage='Arret PostgreSQL';throw e;}}
  }
 }catch(e){console.error('[BB-DATA] Echec : '+stage);console.error(migrationBlocked);if(safeErrors.has(e?.message))console.error('[BB-DATA] Cause : '+e.message);if(/^[A-Z0-9_]{3,30}$/.test(e?.code??''))console.error('[BB-DATA] Code : '+e.code);process.exitCode=1;}
}
