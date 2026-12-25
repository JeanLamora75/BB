import {createHash} from 'node:crypto';
import {transaction} from '../persistence/postgres.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const code=v=>typeof v==='string'&&/^[a-z][a-z0-9_]*$/.test(v);
const fail=(message,status=409)=>Object.assign(Error(message),{status});
// resolveOffer is a trusted server adapter, never a client-provided function or price.
export function createCommerceTransaction({pool,resolveOffer}){
 if(typeof resolveOffer!=='function')throw Error('Missing offer resolver');
 return async function purchase({accountId,commandId,context,sourceId,itemCode,quantity=1,expectedPrice}){
  if(!uuid(accountId)||!uuid(commandId)||!code(context)||typeof sourceId!=='string'||!sourceId.length||sourceId.length>200||!code(itemCode)||!Number.isSafeInteger(quantity)||quantity<1||quantity>2147483647||!Number.isSafeInteger(expectedPrice)||expectedPrice<0||expectedPrice>2147483647)throw fail('Commande invalide',400);
  accountId=accountId.toLowerCase();commandId=commandId.toLowerCase();
  const hash=createHash('sha256').update(JSON.stringify(['commerce',context,sourceId,itemCode,quantity,expectedPrice])).digest('hex');
  return transaction(pool,async client=>{
   const {rows:[prior]}=await client.query('SELECT bb_game.read_command_receipt($1::uuid,$2::uuid) AS receipt',[accountId,commandId]);
   if(prior?.receipt){
    if(prior.receipt.request_hash!==hash)throw fail('Identifiant de commande déjà utilisé');
    return prior.receipt.result;
   }
   const offer=await resolveOffer(client,{accountId,context,sourceId,itemCode,quantity});
   if(!offer||offer.itemCode!==itemCode||offer.available!==true)throw fail('Offre indisponible');
   const total=offer.unitPrice*quantity;
   if(!Number.isSafeInteger(offer.unitPrice)||offer.unitPrice<0||!Number.isSafeInteger(total)||total>2147483647||total!==expectedPrice)throw fail('Le prix a changé');
   const {rows:[settled]}=await client.query('SELECT bb_game.settle_item_purchase($1::uuid,$2,$3::integer,$4::integer) AS result',[accountId,itemCode,quantity,total]);
   const result=settled.result;
   if(offer.afterPurchase)await offer.afterPurchase(client,result);
   await client.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,hash,JSON.stringify(result)]);
   return result;
  });
 };
}
