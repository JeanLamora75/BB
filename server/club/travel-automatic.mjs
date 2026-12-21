import {randomUUID} from 'node:crypto';
import {NarrativeStatus,ExecutionMode} from '../events/narrative-state.mjs';

// One durable step per invocation. The command transaction rechecks the version
// and mode under lock, so concurrent workers cannot settle the same step twice.
export function createAutomaticTravelStep(pool,travelCommand){
 if(typeof travelCommand?.automatic!=='function')throw Error('Canal automatique indisponible');
 return async function step({account_id:accountId,travel_id:travelId,version}){
  const {rows:[claim]}=await pool.query('SELECT bb_game.claim_automatic_travel($1::uuid,$2::uuid,$3::integer) AS value',[accountId,travelId,version]);
  if(!claim?.value)return null;
  const {rows:[row]}=await pool.query('SELECT bb_game.lock_pending_travel($1::uuid) AS value',[accountId]);
  const pending=row?.value,state=pending?.resolution_state,narrative=state?.narrative;
  if(pending?.id!==travelId||state?.version!==claim.value.version||narrative?.executionMode!==ExecutionMode.AUTOMATIC)return null;
  const command={accountId,travelId,version:state.version,commandId:randomUUID()};
  if(narrative.status===NarrativeStatus.CHOICE){
   command.operation='resolve';
   command.choiceCode=pending.configuration_snapshot.automaticChoices?.[state.continuation?.resolution_code];
   if(typeof command.choiceCode!=='string')throw Error('Choix automatique absent');
  }else if([NarrativeStatus.OPENING,NarrativeStatus.NARRATIVE].includes(narrative.status)){
   command.operation='advance';
  }else throw Error('État automatique non pris en charge');
  return travelCommand.automatic(command);
 };
}
