import {withGenerationReferenceLock} from './generation-reference-lock.mjs';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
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
const reportFor=batch=>({created:batch.players.length,male:batch.players.filter(p=>p.gender==='male').length,female:batch.players.filter(p=>p.gender==='female').length,portraitsPending:batch.players.filter(p=>p.portrait_config===null&&p.portrait_path===null).length});
const validReport=(v,n)=>keys(v,['created','male','female','portraitsPending'])&&Object.keys(v).length===4&&Object.values(v).every(x=>Number.isSafeInteger(x)&&x>=0&&x<=n)&&v.created===n&&v.male+v.female===n;
const result=(batch)=>({id:batch.id,ids:batch.players.map(p=>p.id),quantity:batch.players.length,report:reportFor(batch)});
export function createPlayerGenerationSession(db,{limit=1000}={}){
 check(Number.isSafeInteger(limit)&&limit>=1&&limit<=1000,'INVALID_GENERATION_LIMIT');
 let draft=null,busy=false,confirming=0;
 const ticketFor=batch=>({id:batch.id,ids:batch.players.map(p=>p.id),digest:hash(batch.players),report:reportFor(batch)});
 const receiptFor=batch=>{const data=ticketFor(batch);return {...data,signature:randomBytes(32).toString('hex')};};
 function verifyReceipt(receipt){
  check(keys(receipt,['id','ids','digest','signature','report'])&&uuid.test(receipt.id)&&Array.isArray(receipt.ids)&&receipt.ids.length>=1&&receipt.ids.length<=limit&&receipt.ids.every(id=>typeof id==='string'&&uuid.test(id))&&new Set(receipt.ids).size===receipt.ids.length&&/^[a-f0-9]{64}$/.test(receipt.digest)&&/^[a-f0-9]{64}$/.test(receipt.signature),'INVALID_RECEIPT');
  check(!Object.hasOwn(receipt,'report')||validReport(receipt.report,receipt.ids.length),'INVALID_RECEIPT');
 }
 // New receipts bind the entire immutable report to the existing append-only hash.
 // Legacy receipts remain recoverable without inventing historical counts.
 const tokenHash=receipt=>Object.hasOwn(receipt,'report')?hash(receipt):createHash('sha256').update(receipt.signature,'hex').digest('hex');
 async function confirm(receipt){
  verifyReceipt(receipt);
  return withGenerationReferenceLock(()=>db.transaction(async client=>{
   await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[receipt.id]);
   const {rows:[registry]}=await client.query("SELECT to_regclass('public.player_generation_receipts') IS NOT NULL AS ready");
   check(registry.ready,'GENERATION_MIGRATION_REQUIRED',409);
   const {rows:[stored]}=await client.query('SELECT token_hash,digest,player_ids FROM public.player_generation_receipts WHERE id=$1',[receipt.id]);
   if(stored){
    check(timingSafeEqual(Buffer.from(stored.token_hash),Buffer.from(tokenHash(receipt)))&&stored.digest===receipt.digest&&equal(stored.player_ids,receipt.ids),'INVALID_RECEIPT',403);
    return {id:receipt.id,ids:receipt.ids,quantity:receipt.ids.length,report:receipt.report??null,replayed:true};
   }
   if(draft?.batch.id===receipt.id)check(equal(draft.receipt,receipt),'INVALID_RECEIPT',403);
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
   await client.query('INSERT INTO public.player_generation_receipts(id,token_hash,digest,player_ids) VALUES ($1,$2,$3,$4)',[receipt.id,tokenHash(receipt),receipt.digest,receipt.ids]);
   return {...result(batch),replayed:false};
  }));
 }
 return async(action,input)=>{
  if(action==='confirm'){
   check(keys(input,['receipt']),'INVALID_REQUEST');
   if(busy)fail('GENERATION_BUSY',429);
   confirming++;
   try{const response=await confirm(input.receipt);if(draft?.batch.id===input.receipt.id)draft=null;return response;}finally{confirming--;}
  }
  if(busy||confirming)fail('GENERATION_BUSY',429);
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
   fail('INVALID_REQUEST');
  }finally{busy=false;}
 };
}
