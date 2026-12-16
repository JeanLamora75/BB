import {createHash} from 'node:crypto';
import {loadGenerationSnapshot,generatePlayerBatch} from './player-generation.mjs';
import {portraitGeneration,createPortraitGenerationSession} from './portrait-generation.mjs';
import {validatePortraitWrite} from './portrait-write-contract.mjs';

const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export const generationDigest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const codes=new Set(['NOT_HOMOLOGATED','CATALOGUE_UNAVAILABLE','NO_COMPATIBLE_CONFIGURATION','HISTORICAL_REFERENCE_UNAVAILABLE','PORTRAIT_GENERATOR_UNAVAILABLE','PORTRAIT_VALIDATOR_UNAVAILABLE','COMPOSITION_FAILED','INVALID_MASTER','RESOURCE_DIGEST_MISMATCH','UNPROVEN_GRAPHIC_COMBINATION','PRODUCTION_MODE_REQUIRED','INVALID_GRAPHIC_IDENTITY','GRAPHIC_REFERENCE_CHANGED']);
const diagnostic=(e,fallback='PORTRAIT_GENERATOR_UNAVAILABLE')=>codes.has(e?.code??e?.message)?(e.code??e.message):fallback;
const fail=code=>{throw Object.assign(Error(code),{code,status:409});};
const same=(a,b)=>generationDigest(a)===generationDigest(b);
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;};

export async function loadR2GenerationSnapshot(db,race,{fast=false}={}){
 const original=await loadGenerationSnapshot(db,race);
 const graphics={};
 await Promise.all(['male','female'].map(async gender=>{
  try{
   const c=await portraitGeneration(fast?'catalogue-reference':'catalogue',{race,gender});
   if(c?.catalogue?.speciesId!==race||c?.catalogue?.gender!==gender||c.experimental!==false)fail('INVALID_GRAPHIC_IDENTITY');
   graphics[gender]={status:c.catalogue.status,allowed:c.generationAllowed===true&&c.catalogue.status==='homologated',provenance:c.provenance};
  }catch(e){graphics[gender]={status:'unavailable',allowed:false,diagnostic:diagnostic(e)};}
 }));
 return freeze({...original,graphics,revision:generationDigest({base:original.revision,graphics})});
}

export function assertR2Portrait(p,snapshot,verification){
 const c=p.portrait_config,graphic=snapshot.graphics[p.gender];
 if(!c||p.portrait_path!==null||c.generation?.mode!=='production'||c.identity?.speciesId!==p.race_id||c.identity?.gender!==p.gender||c.identity?.appearanceRevision!==1)fail('INVALID_GRAPHIC_IDENTITY');
 if(!graphic?.allowed||!same(c.provenance,graphic.provenance))fail('GRAPHIC_REFERENCE_CHANGED');
 if(!verification||verification.configSha256!==generationDigest(c)||!hex(verification.pngSha256)||!hex(verification.pixelSha256)||verification.width!==512||verification.height!==512||verification.mode!=='RGBA'||!['PASS','OPAQUE_BACKGROUND_ACCEPTED'].includes(verification.alphaStatus))fail('COMPOSITION_FAILED');
}

export async function generateR2PlayerBatch(snapshot,input,{limit=1000,compose,store}={}){
 const session=createPortraitGenerationSession();
 try{
 const verifyComposition=compose??(p=>portraitGeneration(store?'compose-master':'verify-composition',{race:p.race_id,gender:p.gender,config:p.portrait_config},{session}));
 const portrait=async (race,gender)=>{
  const graphic=snapshot.graphics[gender];
  if(!graphic?.allowed)return {config:null,diagnostic:graphic?.diagnostic??(graphic?.status==='candidate'?'NOT_HOMOLOGATED':'CATALOGUE_UNAVAILABLE')};
  try{
   const {config}=await portraitGeneration('generate',{race,gender,existing:false,replace:false},{session});
   if(!same(config?.provenance,graphic.provenance))return {config:null,diagnostic:'GRAPHIC_REFERENCE_CHANGED'};
   return {config};
  }catch(e){return {config:null,diagnostic:diagnostic(e)};}
 };
 const validate=store?async p=>(await portraitGeneration('validate-production',{race:p.race_id,gender:p.gender,config:p.portrait_config},{session})).config:validatePortraitWrite;
 const original=await generatePlayerBatch(snapshot,input,{limit,portrait,validate});
 const byId=new Map(original.diagnostics.map(d=>[d.id,d.code]));
 const players=[],diagnostics=[],compositions={};
 const verify=async p=>{
  if(!p.portrait_config){return {diagnostic:{id:p.id,gender:p.gender,code:byId.get(p.id)??'PORTRAIT_GENERATOR_UNAVAILABLE'}};}
  try{
   const result=await verifyComposition(p);
   const v=result?.verification;
   if(result?.ok!==true||!v||!Object.entries(p.portrait_config.provenance).every(([k,value])=>v.provenance?.[k]===value))fail('COMPOSITION_FAILED');
   const proof={configSha256:generationDigest(p.portrait_config),pngSha256:v.pngSha256,pixelSha256:v.pixelSha256,width:v.width,height:v.height,mode:v.mode,alphaStatus:v.alphaStatus};
   assertR2Portrait(p,snapshot,proof);
   if(store)await store.put(p,result,proof);
   return {player:p,proof};
  }catch(e){return {diagnostic:{id:p.id,gender:p.gender,code:diagnostic(e,'COMPOSITION_FAILED')}};}
 };
 // Bound queued work and preserve original player order; the worker serializes composition.
 for(let offset=0;offset<original.players.length;offset+=2){
  const results=await Promise.all(original.players.slice(offset,offset+2).map(verify));
  for(const result of results){if(result.diagnostic)diagnostics.push(result.diagnostic);else{players.push(result.player);compositions[result.player.id]=result.proof;}}
 }
 return freeze({id:original.id,race:input.race,referenceRevision:snapshot.revision,ratio:original.ratio,players,diagnostics,compositions});
 }finally{session.close();}
}
