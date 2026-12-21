import {createHash} from 'node:crypto';
import {transaction} from '../persistence/postgres.mjs';

const fail=(message,status=409)=>Object.assign(Error(message),{status});
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

// Internal boundary: the authenticated account and settlement callback are supplied by the server.
export function createTravelTransaction(pool,repository){
 if(typeof repository?.lockClub!=='function'||typeof repository?.lockRoster!=='function'||typeof repository?.lockPending!=='function')throw Error('Repository voyage incomplet');
 return async function run({accountId,commandId,operation,destinationId,travelId,choiceCode,version},settle){
  if(!uuid(accountId)||!uuid(commandId)||typeof settle!=='function')throw fail('Commande invalide',400);
  let fingerprint;
  if(operation==='start'&&typeof destinationId==='string'&&destinationId.length>0&&destinationId.length<=200)fingerprint=['travel','start',destinationId];
  else if(operation==='resolve'&&uuid(travelId)&&typeof choiceCode==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(choiceCode)&&Number.isSafeInteger(version)&&version>=0)fingerprint=['travel','resolve',travelId.toLowerCase(),choiceCode,version];
  else if(operation==='advance'&&uuid(travelId)&&Number.isSafeInteger(version)&&version>=0)fingerprint=['travel','advance',travelId.toLowerCase(),version];
  else throw fail('Commande de voyage invalide',400);
  const requestHash=createHash('sha256').update(JSON.stringify(fingerprint)).digest('hex');
  for(let attempt=0;;attempt++){
   try{return await transaction(pool,async client=>{
    await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
    const club=await repository.lockClub(client,accountId);
    if(!club)throw fail('Club introuvable',404);
    const {rows:[prior]}=await client.query('SELECT bb_game.read_command_receipt($1::uuid,$2::uuid) AS receipt',[accountId,commandId]);
    if(prior.receipt){
     if(prior.receipt.request_hash!==requestHash)throw fail('Identifiant de commande déjà utilisé');
     return prior.receipt.result;
    }
    const roster=await repository.lockRoster(client,accountId);
    const pending=await repository.lockPending(client,accountId);
    if(operation==='start'&&pending)throw fail('Un voyage est déjà en cours');
    if((operation==='resolve'||operation==='advance')&&(!pending||pending.id!==travelId.toLowerCase()||pending.resolution_state?.version!==version))throw fail('Voyage ou choix obsolète');
    const {rows:[clock]}=await client.query('SELECT clock_timestamp() AS now');
    const now=new Date(clock.now).getTime();
    if(!Number.isFinite(now))throw Error('Horloge serveur invalide');
    const result=await settle({client,club,roster,pending,now});
    await client.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,requestHash,JSON.stringify(result)]);
    return result;
   });}catch(error){
    if(attempt>=2||!['40001','40P01'].includes(error?.code))throw error;
   }
  }
 };
}
