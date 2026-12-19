import {createHash} from 'node:crypto';
import {transaction} from '../persistence/postgres.mjs';
import {assertTrainingAvailability} from './active-effects.mjs';

const fail=(message,status=409)=>Object.assign(Error(message),{status});

// Internal boundary only: never expose the settlement callback to clients.
// Lock acquisition and persistence are delegated to the privileged repository.
export function createTrainingTransaction(pool,repository){
 if(typeof repository?.lockClub!=='function'||typeof repository?.lockPlayer!=='function')throw Error('Repository entraînement incomplet');
 return async function run({accountId,playerId,commandId,eventCode},settle){
  if(typeof accountId!=='string'||typeof playerId!=='string'||typeof settle!=='function'||typeof eventCode!=='string'||typeof commandId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(commandId))throw fail('Commande invalide',400);
  // Retry only confirmed PostgreSQL serialization/deadlock aborts, never ambiguous connection failures.
  for(let attempt=0;;attempt++){
   try{return await transaction(pool,async client=>{
   await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
   const club=await repository.lockClub(client,accountId);
   if(!club)throw fail('Club introuvable',404);
   const requestHash=createHash('sha256').update(JSON.stringify(['training',playerId,eventCode])).digest('hex');
   const {rows:[prior]}=await client.query('SELECT bb_game.read_command_receipt($1::uuid,$2::uuid) AS receipt',[accountId,commandId]);
   if(prior.receipt){if(prior.receipt.request_hash!==requestHash)throw fail('Identifiant de commande déjà utilisé');return prior.receipt.result;}
   const player=await repository.lockPlayer(client,accountId,playerId);
   if(!player||player.club_id!==club.id)throw fail('Joueur introuvable',404);
   const {rows:[clock]}=await client.query('SELECT clock_timestamp() AS now');
   const now=new Date(clock.now).getTime();
   if(!Number.isFinite(now))throw Error('Horloge serveur invalide');
   assertTrainingAvailability(player,now);
   const result=await settle({client,club,player,now,eventCode});
   await client.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,requestHash,JSON.stringify(result)]);
   return result;
   });}catch(error){
    if(attempt>=2||!['40001','40P01'].includes(error?.code))throw error;
   }
  }
 };
}

export const postgresTrainingLocks=Object.freeze({
 async lockClub(client,accountId){
  const {rows:[row]}=await client.query('SELECT bb_game.lock_training_club($1::uuid) AS club',[accountId]);
  return row.club;
 },
 async lockPlayer(client,accountId,playerId){
  const {rows:[row]}=await client.query('SELECT bb_game.lock_training_player($1::uuid,$2::uuid) AS player',[accountId,playerId]);
  return row.player;
 }
});
