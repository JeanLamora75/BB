import {loadPayrollConfig} from '../../src/player-lifecycle/payroll-config.mjs';
import {createHash} from 'node:crypto';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const fail=(message,status=409)=>Object.assign(Error(message),{status});
export function createRecruitmentTransaction({repository,storage,listRaceIds,onError=()=>{},loadConfig=loadPayrollConfig}){
 return async function purchase({accountId,commandId,raceId,playerId,price}){
  if(!uuid(accountId)||!uuid(commandId)||!uuid(playerId)||!Number.isSafeInteger(price)||price<0||price>2147483647||!(await listRaceIds()).includes(raceId))throw fail('Commande invalide',400);
  accountId=accountId.toLowerCase();commandId=commandId.toLowerCase();playerId=playerId.toLowerCase();
  const hash=createHash('sha256').update(JSON.stringify(['recruitment',raceId,playerId,price])).digest('hex');
  return repository.withRaceLock(raceId,async({client})=>{
   let result;
   await client.query('BEGIN');
   try{
    const {rows:[prior]}=await client.query('SELECT bb_game.read_command_receipt($1::uuid,$2::uuid) AS receipt',[accountId,commandId]);
    if(prior.receipt){
     if(prior.receipt.request_hash!==hash)throw fail('Identifiant de commande déjà utilisé');
     result=prior.receipt.result;
    }else{
     const state=await storage.readRace(raceId);
     if(!state?.playerIds.includes(playerId))throw fail('Offre indisponible');
     const cfg=await loadConfig();
     const {rows:[settled]}=await client.query('SELECT bb_game.settle_recruitment($1::uuid,$2::uuid,$3,$4::integer,$5,$6) AS result',[accountId,playerId,raceId,price,cfg.salaryRatePercent,cfg.maxReputationBonusPercent]);
     result={...settled.result,replacement:{commandId,accountId,raceId,quantity:1}};
     await client.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,hash,JSON.stringify(result)]);
    }
    await client.query('COMMIT');
   }catch(error){await client.query('ROLLBACK');throw error;}
   // SQL is authoritative. A failed JSON write is repaired by the next market refresh.
   try{
    const state=await storage.readRace(raceId);
    if(state?.playerIds.includes(playerId))await storage.writeRace(raceId,{...state,playerIds:state.playerIds.filter(id=>id!==playerId),revision:state.revision+1});
   }catch(error){onError(error);}
   return result;
  });
 };
}
