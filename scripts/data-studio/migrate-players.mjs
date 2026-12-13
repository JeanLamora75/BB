import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {inspectPlayersPair,migratePlayers,playersBlocked} from './players-core.mjs';
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 try{
  const args=process.argv.slice(2).join(' '),diagnostic=args==='--check';
  if(!diagnostic){
   if(args!=='--apply-after-backup'||!process.stdin.isTTY)throw Error(playersBlocked);
   const io=createInterface({input:process.stdin,output:process.stdout});
   let answer;try{answer=await io.question('Sauvegarde restaurable verifiee et GO explicite obtenus ? Tapez MIGRER PLAYERS : ');}finally{io.close();}
   if(answer.trim()!=='MIGRER PLAYERS')throw Error(playersBlocked);
  }
  const runtime=createPostgresRuntime(console.log),session=await runtime.start();
  try{
   if(!diagnostic&&!session.owned)throw Error(playersBlocked);
   const secrets=await readCredentials(),{Client}=(await import('pg')).default;
   const factory=database=>new Client({...connectionOptions('owner',secrets),database});
   const states=diagnostic?await inspectPlayersPair(factory,session.id):await migratePlayers(session.id,factory);
   console.log(JSON.stringify({bb_test:states[0],bb:states[1]}));
   if(states.includes('incompatible'))process.exitCode=1;
  }finally{if(session.owned)await runtime.stop();}
 }catch(e){console.error(playersBlocked);if(/^[A-Z0-9_]{3,30}$/.test(e.code??''))console.error(e.code);process.exitCode=1;}
}
