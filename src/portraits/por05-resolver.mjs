import {hash,logical,mode,profile,failure,profileKey} from './por05-contract.mjs';
import {Quotas} from './por05-quotas.mjs';
import {NegativeCache,CircuitBreaker,recoveryPolicies} from './por05-recovery.mjs';
const fallbackCodes=new Set(['NO_PORTRAIT','AMBIGUOUS_MODE','INVALID_CONFIG','UNSUPPORTED_CATALOGUE','RESOURCE_UNAVAILABLE','CUSTOM_MISSING','CUSTOM_INVALID','CUSTOM_UNAVAILABLE','RENDER_FAILED','CACHE_UNAVAILABLE','SERVICE_BUSY','RESOLUTION_TIMEOUT']);
const durable=new Set(['INVALID_CONFIG','UNSUPPORTED_CATALOGUE','RESOURCE_UNAVAILABLE','CUSTOM_MISSING','CUSTOM_INVALID']);
function deadline(p,ms){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(failure('RESOLUTION_TIMEOUT')),Math.max(0,ms));})]).finally(()=>clearTimeout(timer));}
export class PortraitResolver{
 constructor({authenticate,authorize,snapshot,inspect,materialize,neutral,quotas=new Quotas(),negative=new NegativeCache(),now=Date.now,resolutionMs=3000,totalMs=5000}){
  for(const f of [authenticate,authorize,snapshot,inspect,materialize,neutral])if(typeof f!=='function')throw TypeError('Missing portrait dependency');
  Object.assign(this,{authenticate,authorize,snapshot,inspect,materialize,neutral,quotas,negative,now,resolutionMs,totalMs,circuits:{procedural:new CircuitBreaker({now}),custom:new CircuitBreaker({now})},metrics:new Map()});
 }
 count(k){this.metrics.set(k,(this.metrics.get(k)??0)+1);}
 async resolve(request){
  const start=this.now();const bounded=(fn,ms=this.totalMs)=>deadline(Promise.resolve().then(fn),Math.min(ms,this.totalMs-(this.now()-start)));
  let p,player,source,identity;
  const fail=(code,status)=>{this.count(code);return {http:status,body:{code},cache:'no-store'};};
  try{p=profile(request.params??new URLSearchParams());}catch(e){return fail(e.code,400);}
  try{
   identity=await bounded(()=>this.authenticate(request));
   if(typeof identity!=='string'||!identity)return fail('AUTH_REQUIRED',401);
   if(!this.quotas.take(identity,'general')||(request.kind==='metadata'&&!this.quotas.take(identity,'metadata')))return fail('RATE_LIMITED',429);
   const rights=await bounded(()=>this.authorize(identity,request.playerId,request.renderId));
   if(rights!=='allow')return rights==='hidden'?fail('PLAYER_NOT_FOUND',404):rights==='deny'?fail('ACCESS_DENIED',403):fail('AUTHORIZATION_UNAVAILABLE',503);
   player=await bounded(()=>this.snapshot(request.playerId));
   if(!player)return fail('PLAYER_NOT_FOUND',404);
  }catch{return fail('AUTHORIZATION_UNAVAILABLE',503);}
  source=mode(player);
  const immutable=request.kind==='render';
  const base=logical(request.playerId,source,p);
  const fallback=async(code)=>{
   this.count(code);
   if(immutable)return fail('RENDER_NOT_FOUND',404);
   const body={...base,resolvedMode:'neutral',status:'fallback',code,fallback:true,retryable:Object.hasOwn(recoveryPolicies,code)};
   if(request.kind==='metadata')return {http:200,body,cache:'no-store'};
   try{return {http:200,body,bytes:await bounded(()=>this.neutral(p)),cache:'no-store'};}catch{return fail('FALLBACK_UNAVAILABLE',503);}
  };
  if(source==='none'||source==='ambiguous')return fallback(source==='none'?'NO_PORTRAIT':'AMBIGUOUS_MODE');
  let known;
  try{known=await bounded(()=>this.inspect(player,p,request.renderId),this.resolutionMs);}catch(e){return fallback(fallbackCodes.has(e.code)?e.code:'RENDER_FAILED');}
  if(immutable&&known?.associated!==true)return fail('RENDER_NOT_FOUND',404);
  const ready=(v)=>{
   if(!v||!Buffer.isBuffer(v.bytes)||! /^[a-f0-9]{64}$/.test(v.renderId))throw failure('RENDER_FAILED');
   if(immutable&&v.renderId!==request.renderId)return fail('RENDER_NOT_FOUND',404);
   const body={...base,resolvedMode:source,status:'ready',code:source==='custom'?'OK_CUSTOM':'OK_PROCEDURAL',renderId:v.renderId};
   this.count(body.code);
   if(request.kind==='metadata')return {http:200,body,cache:'no-store'};
   const etag='"'+hash(v.bytes)+'"';
   const notModified=(request.ifNoneMatch??'').split(',').map(s=>s.trim()).some(s=>s==='*'||s===etag||s==='W/'+etag);
   return {http:notModified?304:200,body,bytes:notModified?undefined:v.bytes,etag,cache:'private, no-cache'};
  };
  if(known?.bytes){try{return ready(known);}catch{return fallback('RENDER_FAILED');}}
  if(request.kind==='metadata')return {http:200,body:{...base,code:known?.code??null},cache:'no-store'};
  const key=hash(Buffer.from(JSON.stringify([request.playerId,source,player.portrait_config,player.portrait_path,known?.revision,profileKey(p),request.renderId])));
  const blocked=this.negative.blocked(key);if(blocked)return fallback(blocked.code);
  const release=this.quotas.take(identity,'costly');if(!release)return fail('RATE_LIMITED',429);
  const circuit=this.circuits[source],ticket=circuit.acquire();
  if(!ticket){release();return fallback('SERVICE_BUSY');}
  let operation;
  try{
   operation=Promise.resolve().then(()=>this.materialize(player,p,known,request.renderId));
   operation.then(release,release);
   const v=await bounded(()=>operation,this.resolutionMs);
   const result=ready(v);if(result.http!==404){this.negative.success(key);circuit.finish(ticket,'success');}else circuit.finish(ticket,'business');
   return result;
  }catch(e){
   const code=fallbackCodes.has(e.code)?e.code:'RENDER_FAILED';
   circuit.finish(ticket,Object.hasOwn(recoveryPolicies,code)?'technical':'business');
   if(durable.has(code)||Object.hasOwn(recoveryPolicies,code))this.negative.fail(key,code,{durable:durable.has(code)});
   return fallback(code);
  }
 }
}
