import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {migrateGenerationReceipts,generationMigrationBlocked} from './generation-receipts-core.mjs';
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 try{
  if(process.argv.slice(2).join(' ')!=='--apply-after-backup'||!process.stdin.isTTY)throw Error(generationMigrationBlocked);
  const io=createInterface({input:process.stdin,output:process.stdout});let answer;
  try{answer=await io.question('Sauvegarde restaurable verifiee et GO explicite obtenus ? Tapez MIGRER GENERATION : ');}finally{io.close();}
  if(answer.trim()!=='MIGRER GENERATION')throw Error(generationMigrationBlocked);
  const runtime=createPostgresRuntime(console.log),session=await runtime.start();
  try{
   if(!session.owned)throw Error(generationMigrationBlocked);
   const secrets=await readCredentials(),{Client}=(await import('pg')).default;
   const factory=database=>new Client({...connectionOptions('owner',secrets),database});
   console.log(JSON.stringify(await migrateGenerationReceipts(factory,session.id,{backupVerified:true,authorized:true})));
  }finally{if(session.owned)await runtime.stop();}
 }catch(e){console.error(generationMigrationBlocked);process.exitCode=1;}
}
