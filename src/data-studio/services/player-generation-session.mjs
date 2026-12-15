import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {loadGenerationSnapshot,generatePlayerBatch,planRatio} from './player-generation.mjs';
import {playerCatalog} from './players.mjs';
import {validatePortraitWrite} from './portrait-write-contract.mjs';

const fail=(code,status=400)=>{throw Object.assign(Error(code),{status,code});};
const check=(condition,code,status)=>{if(!condition)fail(code,status);};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fields='id team_id first_name race_id position_id gender status player_type last_name nickname birthplace_id profile_id portrait_path injury_code age ma st ag av value height_cm weight_kg morale salary xp reputation fatigue niggling_injuries matches_played touchdowns completions interceptions casualties mvp_awards knockouts kills catches ejections skills portrait_config is_captain injury_until'.split(' ');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const keys=(v,allowed)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>allowed.includes(k));
const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const result=(batch)=>({id:batch.id,ids:batch.players.map(p=>p.id),quantity:batch.players.length});
export function createPlayerGenerationSession(db,{limit=1000}={}){
 check(Number.isSafeInteger(limit)&&limit>=1&&limit<=1000,'INVALID_GENERATION_LIMIT');
 const secret=randomBytes(32);
 let draft=null,busy=false;
 const sign=v=>createHmac('sha256',secret).update(JSON.stringify(canonical(v))).digest('hex');
 const ticketFor=batch=>({id:batch.id,ids:batch.players.map(p=>p.id),digest:hash(batch.players)});
 const receiptFor=batch=>{const data=ticketFor(batch);return {...data,signature:sign(data)};};
 function verifyReceipt(receipt){
  check(keys(receipt,['id','ids','digest','signature'])&&uuid.test(receipt.id)&&Array.isArray(receipt.ids)&&receipt.ids.length>=1&&receipt.ids.length<=limit&&receipt.ids.every(id=>typeof id==='string'&&uuid.test(id))&&new Set(receipt.ids).size===receipt.ids.length&&/^[a-f0-9]{64}$/.test(receipt.digest)&&/^[a-f0-9]{64}$/.test(receipt.signature),'INVALID_RECEIPT');
  const {signature,...data}=receipt;
  check(timingSafeEqual(Buffer.from(signature),Buffer.from(sign(data))),'INVALID_RECEIPT',403);
 }
 async function rowsFor(client,ids){
  return (await client.query('SELECT * FROM public.players WHERE id=ANY($1::uuid[])',[ids])).rows;
 }
 async function confirm(receipt){
  verifyReceipt(receipt);
  return db.transaction(async client=>{
   await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[receipt.id]);
   const existing=await rowsFor(client,receipt.ids);
   if(existing.length){
    check(existing.length===receipt.ids.length,'BATCH_CONFLICT',409);
    const byId=new Map(existing.map(p=>[p.id,p]));
    const projection=receipt.ids.map(id=>Object.fromEntries(fields.map(k=>[k,byId.get(id)[k]])));
    check(hash(projection)===receipt.digest,'BATCH_CONFLICT',409);
    return {id:receipt.id,ids:receipt.ids,quantity:receipt.ids.length,replayed:true};
   }
   check(draft&&draft.batch.id===receipt.id&&equal(draft.receipt,receipt),'PREVIEW_EXPIRED',409);
   const batch=draft.batch;
   // The destination lock prevents concurrent inserts, edits and deletes during revision checking and insertion.
   await client.query('LOCK TABLE public.destinations IN SHARE MODE');
   const fresh=await loadGenerationSnapshot(client,batch.players[0].race_id);
   check(fresh.revision===batch.referenceRevision,'REFERENCES_CHANGED',409);
   for(const p of batch.players){
    if(p.portrait_config!==null)await validatePortraitWrite(p,null,{normalize:false});
    const values=fields.map(k=>k==='portrait_config'&&p[k]!==null?JSON.stringify(p[k]):p[k]);
    await client.query('INSERT INTO public.players ('+fields.join(',')+') VALUES ('+fields.map((_,i)=>'$'+(i+1)).join(',')+')',values);
   }
   const final=await loadGenerationSnapshot(client,batch.players[0].race_id);
   check(final.revision===batch.referenceRevision,'REFERENCES_CHANGED',409);
   return {...result(batch),replayed:false};
  });
 }
 return async(action,input)=>{
  if(busy)fail('GENERATION_BUSY',429);
  busy=true;
  try{
   if(action==='catalogue'){
    check(keys(input,[]),'INVALID_REQUEST');
    const c=await playerCatalog();return {races:c.races,positions:c.positions,profiles:c.profiles,limit};
   }
   if(action==='preview'){
    check(keys(input,['race','position','quantity','malePercent','confirmedMale']),'INVALID_REQUEST');
    planRatio(input.quantity,input.malePercent,{limit});
    const snapshot=await loadGenerationSnapshot(db,input.race);
    const batch=await generatePlayerBatch(snapshot,input,{limit});
    const receipt=receiptFor(batch);draft={batch,receipt};
    return {batch,receipt};
   }
   if(action==='cancel'){
    check(keys(input,['id'])&&typeof input.id==='string'&&uuid.test(input.id),'INVALID_REQUEST');
    check(draft?.batch.id===input.id,'PREVIEW_EXPIRED',409);
    draft=null;return {cancelled:true};
   }
   if(action==='confirm'){
    check(keys(input,['receipt']),'INVALID_REQUEST');
    const response=await confirm(input.receipt);
    if(draft?.batch.id===input.receipt.id)draft=null;
    return response;
   }
   fail('INVALID_REQUEST');
  }finally{busy=false;}
 };
}
