import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {assertMigrationIdentity,inspectSponsorsImages,migrateSponsorsImagesOnClient,migrationBlocked} from './sponsors-images-core.mjs';

export async function migrateSponsorsImages(sessionId,clientFactory){
 // Preflight both databases before any DDL. A prior interrupted run may be resumed explicitly.
 for(const database of ['bb_test','bb']){
  const c=clientFactory(database);
  try{await c.connect();await assertMigrationIdentity(c,database,sessionId);
   if(!['legacy','ready'].includes(await inspectSponsorsImages(c,database)))throw Error(migrationBlocked);
  }finally{await c.end();}
 }
 const results=[];
 for(const database of ['bb_test','bb']){
  const c=clientFactory(database);
  try{await c.connect();results.push({database,state:await migrateSponsorsImagesOnClient(c,database,sessionId)});}
  finally{await c.end();}
 }
 return results;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 try{
  if(process.argv.slice(2).join(' ')!=='--apply-after-backup'||!process.stdin.isTTY)throw Error(migrationBlocked);
  const io=createInterface({input:process.stdin,output:process.stdout});
  let answer;
  try{answer=await io.question('DS-FIX02 : sauvegarde froide recente, restauration verifiee et Go explicite obtenus ? Tapez MIGRER BB : ');}finally{io.close();}
  if(answer!=='MIGRER BB')throw Error(migrationBlocked);
  const runtime=createPostgresRuntime();
  const session=await runtime.start();
  try{
   if(!session.owned)throw Error('Fermez Data Studio et arretez le cluster avant migration');
   const secrets=await readCredentials(),{Client}=(await import('pg')).default;
   const results=await migrateSponsorsImages(session.id,database=>new Client({...connectionOptions('owner',secrets),database}));
   for(const r of results)console.log('[BB-DATA] '+r.database+' : '+r.state);
  }finally{if(session.owned)await runtime.stop();}
 }catch(e){console.error(migrationBlocked);if(/^[A-Z0-9_]{3,30}$/.test(e?.code??''))console.error(e.code);process.exitCode=1;}
}
