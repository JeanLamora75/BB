import {transaction} from '../persistence/postgres.mjs';
import {assertTrainingAvailability} from './active-effects.mjs';

const fail=(message,status=409)=>Object.assign(Error(message),{status});

// Internal boundary only: never expose the settlement callback to clients.
// Lock acquisition and persistence are delegated to the privileged repository.
export function createTrainingTransaction(pool,repository){
 if(typeof repository?.lockClub!=='function'||typeof repository?.lockPlayer!=='function')throw Error('Repository entraînement incomplet');
 return async function run({accountId,playerId},settle){
  if(typeof accountId!=='string'||typeof playerId!=='string'||typeof settle!=='function')throw fail('Commande invalide',400);
  return transaction(pool,async client=>{
   await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
   const club=await repository.lockClub(client,accountId);
   if(!club)throw fail('Club introuvable',404);
   const player=await repository.lockPlayer(client,club.id,playerId);
   if(!player||player.club_id!==club.id)throw fail('Joueur introuvable',404);
   const {rows:[clock]}=await client.query('SELECT clock_timestamp() AS now');
   const now=new Date(clock.now).getTime();
   if(!Number.isFinite(now))throw Error('Horloge serveur invalide');
   assertTrainingAvailability(player,now);
   return settle({client,club,player,now});
  });
 };
}
