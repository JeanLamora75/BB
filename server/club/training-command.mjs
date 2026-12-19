import {createTrainingTransaction,postgresTrainingLocks} from './training-transaction.mjs';
import {resolveTraining} from './training-resolution.mjs';

// Internal service only. Authentication and the authoritative match lock
// reader must be supplied by the game server, never by the client.
export function createTrainingCommand(pool,{readMatchLock}={}){
 if(typeof readMatchLock!=='function')throw Error('Contrôle serveur des matchs requis');
 const run=createTrainingTransaction(pool,postgresTrainingLocks);
 return async function execute(command){
  return run(command,async context=>{
   const matchLocked=await readMatchLock(context.client,context.club.id);
   const {changes,result}=await resolveTraining({...context,matchLocked});
   await context.client.query('SELECT bb_game.persist_training($1::uuid,$2::uuid,$3::jsonb)',
    [command.accountId,context.player.id,JSON.stringify(changes)]);
   return result;
  });
 };
}
