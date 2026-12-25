import {randomUUID,createHash} from 'node:crypto';
import {transaction} from '../persistence/postgres.mjs';
const fail=(message,status=409)=>Object.assign(Error(message),{status});
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
export async function lockPendingEvent(db,accountId){
 const {rows:[row]}=await db.query('SELECT bb_game.lock_pending_event($1::uuid) AS event',[accountId]);
 return row.event;
}
async function save(db,accountId,id,version,state){
 await db.query('SELECT bb_game.save_pending_event($1::uuid,$2::uuid,$3::integer,$4::jsonb)',[accountId,id,version,state===null?null:JSON.stringify(state)]);
}
export async function beginPendingEvent(db,{accountId,origin,configuration,resolution,context,view}){
 if(await lockPendingEvent(db,accountId))throw fail('Un événement est déjà en cours');
 const state={id:randomUUID(),version:1,origin,configuration,resolution,context,view};
 await save(db,accountId,state.id,0,state);
 return state;
}
// Handler runs within the same transaction as the state update and receipt.
// It must derive all consequences from trusted persisted state.
export function createPendingEventCommand({pool,handlers}){
 return async ({accountId,commandId,eventId,version,choiceCode})=>{
  if(!uuid(commandId)||!uuid(eventId)||!Number.isSafeInteger(version)||version<1||typeof choiceCode!=='string'||!/^[a-z0-9_]+$/.test(choiceCode))throw fail('Commande événementielle invalide',400);
  const hash=createHash('sha256').update(JSON.stringify(['pending_event',eventId.toLowerCase(),version,choiceCode])).digest('hex');
  return transaction(pool,async db=>{
   const {rows:[prior]}=await db.query('SELECT bb_game.read_command_receipt($1::uuid,$2::uuid) AS receipt',[accountId,commandId]);
   if(prior?.receipt){if(prior.receipt.request_hash!==hash)throw fail('Commande déjà utilisée');return prior.receipt.result;}
   const state=await lockPendingEvent(db,accountId);
   if(!state||state.id!==eventId.toLowerCase()||state.version!==version)throw fail('Événement absent ou version obsolète');
   const handler=Object.hasOwn(handlers,state.origin)?handlers[state.origin]:null;
   if(typeof handler!=='function')throw fail('Origine événementielle non prise en charge');
   const outcome=await handler(db,{accountId,state,choiceCode});
   if(!outcome||typeof outcome.result!=='object'||outcome.result===null)throw fail('Résultat événementiel invalide');
   const next=outcome.resolution?{...state,version:version+1,resolution:outcome.resolution,view:outcome.result}:null;
   if(outcome.cleared===true){if(next||await lockPendingEvent(db,accountId))throw fail('Clôture événementielle invalide');}
   else await save(db,accountId,state.id,version,next);
   const result={...outcome.result,eventId:state.id,version:next?.version??version,completed:next===null};
   await db.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,hash,JSON.stringify(result)]);
   return result;
  });
 };
}

export async function readPendingEvent(pool,accountId){
 return transaction(pool,async db=>{const state=await lockPendingEvent(db,accountId);return state?{eventId:state.id,version:state.version,origin:state.origin,placeId:state.context?.placeId,completed:false,...state.view}:null;});
}
