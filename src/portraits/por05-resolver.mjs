import {hash,logical,mode,profile,failure,profileKey} from './por05-contract.mjs';
import {classifyIncident} from './por05-taxonomy.mjs';
import {Quotas} from './por05-quotas.mjs';
import {NegativeCache,CircuitBreaker,recoveryPolicies} from './por05-recovery.mjs';
const fallbackCodes=new Set(['NO_PORTRAIT','AMBIGUOUS_MODE','INVALID_CONFIG','UNSUPPORTED_CATALOGUE','RESOURCE_UNAVAILABLE','CUSTOM_MISSING','CUSTOM_INVALID','CUSTOM_UNAVAILABLE','RENDER_FAILED','CACHE_UNAVAILABLE','SERVICE_BUSY','RESOLUTION_TIMEOUT']);
function deadline(p,ms){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(failure('RESOLUTION_TIMEOUT')),Math.max(0,ms));})]).finally(()=>clearTimeout(timer));}
export class PortraitResolver{
 constructor({authenticate,authorize,snapshot,inspect,materialize,neutral,resourceEpochFor,customSourceFor,journal=()=>{},quotas=new Quotas(),negative,now=Date.now,resolutionMs=3000,totalMs=5000}){
  for(const f of [authenticate,authorize,snapshot,inspect,materialize,neutral])if(typeof f!=='function')throw TypeError('Missing portrait dependency');
  Object.assign(this,{authenticate,authorize,snapshot,inspect,materialize,neutral,resourceEpochFor,customSourceFor,journal,quotas,negative:negative??new NegativeCache({now}),now,resolutionMs,totalMs,circuits:{python:new CircuitBreaker({now}),cache:new CircuitBreaker({now}),custom:new CircuitBreaker({now}),inspectPython:new CircuitBreaker({now}),inspectCache:new CircuitBreaker({now})},metrics:new Map(),probes:new Set(),journalWindow:null});
 }
 count(k){this.metrics.set(k,(this.metrics.get(k)??0)+1);}
 report(){return Object.fromEntries(this.metrics);}
 flushJournal(){const w=this.journalWindow;if(!w)return;this.journalWindow=null;try{this.journal({event:'portrait-incidents',counts:{...w.counts}});}catch{}}
 incident(code){if(code==='NO_PORTRAIT')return;const now=this.now();if(this.journalWindow&&now-this.journalWindow.start>=60000)this.flushJournal();if(!this.journalWindow)this.journalWindow={start:now,counts:{}};const c=this.journalWindow.counts;c[code]=(c[code]??0)+1;}
 async resolve(request){
  const result=await this.resolveOnce(request);
  const modeName=['none','ambiguous','procedural','custom'].includes(result.body?.sourceMode)?result.body.sourceMode:'unknown';
  const outcome=result.http>=400?'error':result.body?.fallback?(result.body.code==='NO_PORTRAIT'?'absence':'fallback'):result.body?.status==='ready'?'success':'metadata';
  this.count('resolution:'+modeName+':'+outcome);
  return result;
 }
 async resolveOnce(request){
  const start=this.now();const bounded=(fn,ms=this.totalMs)=>{const budget=Math.min(ms,this.totalMs-(this.now()-start));return budget<=0?Promise.reject(failure('RESOLUTION_TIMEOUT')):deadline(Promise.resolve().then(fn),budget);};
  let p,player,source,identity;
  const resolutionStart=()=>this.now();
  const fail=(code,status)=>{this.count('family:'+classifyIncident(code).family);this.count(code);this.incident(code);this.count('result:error');if([401,403,404,429].includes(status))this.count('result:refused');return {http:status,body:{code},cache:'no-store'};};
  try{p=profile(request.params??new URLSearchParams());}catch(e){return fail(e.code,400);}
  try{
   identity=await bounded(()=>this.authenticate(request));
   if(typeof identity!=='string'||!identity)return fail('AUTH_REQUIRED',401);
   if(!this.quotas.take(identity,'general')||(request.kind==='metadata'&&!this.quotas.take(identity,'metadata')))return fail('RATE_LIMITED',429);
   const rights=await bounded(()=>this.authorize(identity,request.playerId,request.renderId));
   if(rights!=='allow')return rights==='hidden'?fail('PLAYER_NOT_FOUND',404):rights==='deny'?fail('ACCESS_DENIED',403):fail('AUTHORIZATION_UNAVAILABLE',503);
   player=await bounded(async()=>{const row=await this.snapshot(request.playerId);return row?structuredClone(row):null;});
   if(!player)return fail('PLAYER_NOT_FOUND',404);
  }catch{return fail('AUTHORIZATION_UNAVAILABLE',503);}
  source=mode(player);this.count('mode:'+source);
  const started=resolutionStart(), remaining=()=>Math.max(0,this.resolutionMs-(this.now()-started));
  const immutable=request.kind==='render';
  const base=logical(request.playerId,source,p);
  const fallback=async(code,cause)=>{
   const classification=classifyIncident(code,cause);this.count('family:'+classification.family);
   this.count(code);this.incident(code);
   if(immutable)return fail('RENDER_NOT_FOUND',404);
   this.count('result:fallback');if(code==='NO_PORTRAIT')this.count('result:absence');else this.count('result:incident');
   const body={...base,resolvedMode:'neutral',status:'fallback',code,fallback:true,retryable:classification.retryable};
   if(request.kind==='metadata')return {http:200,body,cache:'no-store'};
   try{return {http:200,body,bytes:await bounded(()=>this.neutral(p)),cache:'no-store'};}catch{return fail('FALLBACK_UNAVAILABLE',503);}
  };
  if(source==='none'||source==='ambiguous')return fallback(source==='none'?'NO_PORTRAIT':'AMBIGUOUS_MODE');
  let epoch,customSource;
  try{if(source==='procedural'&&typeof this.resourceEpochFor==='function')epoch=await bounded(()=>this.resourceEpochFor(player),remaining());if(source==='custom'&&typeof this.customSourceFor==='function'){customSource=await bounded(()=>this.customSourceFor(player),remaining());epoch=customSource.epoch;}}catch{return fallback('RESOLUTION_TIMEOUT');}
  const sourceKey=hash(Buffer.from(JSON.stringify([request.playerId,source,player.portrait_config,player.portrait_path,player.revision,epoch,profileKey(p),request.renderId])));
  const inspectKey='inspect:'+sourceKey;
  const classify=e=>fallbackCodes.has(e?.code)?e.code:'RENDER_FAILED';
  const dependency=(code,e)=>source==='custom'?'custom':['python','cache'].includes(e?.dependency)?e.dependency:code==='CACHE_UNAVAILABLE'?'cache':'python';
  const observe=(phase,dep)=>this.count('dependency:'+phase+':'+dep);
  const recordFailure=(key,code,cause)=>{
   const classification=classifyIncident(code,cause);
   if(classification.recovery!=='none')this.negative.fail(key,code,{durable:classification.recovery==='durable'});
   if(code==='RESOLUTION_TIMEOUT')this.count('timeout');
  };
  const suppressed=key=>{const e=this.negative.blocked(key);if(e)this.count('retry:suppressed');return e;};
  const finish=(c,t,outcome)=>{const before=c.state;c.finish(t,outcome);if(before!=='OPEN'&&c.state==='OPEN')this.count('circuit:opened');};
  const recordSuccess=key=>{if(this.negative.get(key))this.count('recovery');this.negative.success(key);};
  const guarded=async(key,names,run)=>{
   const blocked=suppressed(key);if(blocked)throw failure(blocked.code);
   const entry=this.negative.get(key),probe=entry?.count>=10;
   if(probe&&(this.probes.has(key)||this.probes.size>=10000))throw failure('SERVICE_BUSY');
   const tickets=[];
   for(const name of names){const c=this.circuits[name],t=c.acquire();if(!t){for(const [x,y] of tickets)finish(x,y,'business');this.count('circuit:suppressed');throw failure('SERVICE_BUSY');}tickets.push([c,t,name]);}
   if(probe)this.probes.add(key);
   try{if(entry)this.count('retry:attempt');const v=await run();recordSuccess(key);for(const [c,t] of tickets)finish(c,t,'success');return v;}
   catch(e){const code=classify(e),dep=dependency(code,e);observe('inspect',dep);for(const [c,t,name] of tickets)finish(c,t,Object.hasOwn(recoveryPolicies,code)&&name===(dep==='cache'?'inspectCache':'inspectPython')?'technical':'business');recordFailure(key,code,e?.recovery);throw e;}
   finally{if(probe)this.probes.delete(key);}
  };
  let nativeInspectionStarted=false,materializationStarted=false;
  const nativeControl={epoch,native:run=>{
   if(nativeInspectionStarted)throw failure('SERVICE_BUSY');
   nativeInspectionStarted=true;
   return guarded(inspectKey,['inspectPython','inspectCache'],run);
  }};
  const inspectBlocked=typeof this.resourceEpochFor!=='function'?suppressed(inspectKey):null;
  if(inspectBlocked)return fallback(inspectBlocked.code);
  let known;
  try{
   if(typeof this.resourceEpochFor!=='function'&&this.negative.get(inspectKey))this.count('retry:attempt');
   known=await bounded(()=>this.inspect(player,p,request.renderId,typeof this.resourceEpochFor==='function'?nativeControl:undefined),remaining());
   recordSuccess(inspectKey);
  }catch(e){const code=classify(e);if(typeof this.resourceEpochFor!=='function'||code==='RESOLUTION_TIMEOUT')recordFailure(inspectKey,code,e?.recovery);return fallback(code,e?.recovery);}
  // A custom candidate is never an association proof. Only the exact freshly
  // encoded representation of this authorized player's source can establish it.
  if(immutable&&known?.associated!==true&&!(source==='custom'&&known?.customCandidate===true&&typeof this.customSourceFor==='function'&&Buffer.isBuffer(customSource?.bytes)&&/^[a-f0-9]{64}$/.test(request.renderId)))return fail('RENDER_NOT_FOUND',404);
  const ready=(v)=>{
   if(!v||!Buffer.isBuffer(v.bytes)||! /^[a-f0-9]{64}$/.test(v.renderId))throw failure('RENDER_FAILED');
   if(immutable&&v.renderId!==request.renderId)return fail('RENDER_NOT_FOUND',404);
   const body={...base,resolvedMode:source,status:'ready',code:source==='custom'?'OK_CUSTOM':'OK_PROCEDURAL',renderId:v.renderId};
   this.count(body.code);this.count('result:success');
   if(request.kind==='metadata')return {http:200,body,cache:'no-store'};
   const etag='"'+hash(v.bytes)+'"';
   const notModified=(request.ifNoneMatch??'').split(',').map(s=>s.trim()).some(s=>s==='*'||s===etag||s==='W/'+etag);
   return {http:notModified?304:200,body,bytes:notModified?undefined:v.bytes,etag,cache:'private, no-cache'};
  };
  if(known?.bytes){try{return ready(known);}catch{return fallback('RENDER_FAILED');}}
  if(request.kind==='metadata')return {http:200,body:{...base,code:known?.code??null},cache:'no-store'};
  if(customSource)known={...known,customSource};
  const key='render:'+hash(Buffer.from(JSON.stringify([sourceKey,known?.revision])));
  const blocked=suppressed(key);if(blocked)return fallback(blocked.code);
  const probe=this.negative.get(key)?.count>=10;
  if(probe&&(this.probes.has(key)||this.probes.size>=10000)){this.count('retry:suppressed');return fallback('SERVICE_BUSY');}
  const release=this.quotas.take(identity,'costly');if(!release)return fail('RATE_LIMITED',429);
  const names=source==='custom'?['custom']:['python','cache'];
  const tickets=[];
  for(const name of names){
   const circuit=this.circuits[name],ticket=circuit.acquire();
   if(!ticket){for(const [c,t] of tickets)finish(c,t,'business');release();this.count('circuit:suppressed');return fallback('SERVICE_BUSY');}
   tickets.push([circuit,ticket,name]);
  }
  try{
   if(this.negative.get(key))this.count('retry:attempt');
   if(remaining()<=0){release();throw failure('RESOLUTION_TIMEOUT');}
   if(probe)this.probes.add(key);
   const operation=Promise.resolve().then(()=>{if(materializationStarted)throw failure('SERVICE_BUSY');materializationStarted=true;this.count('attempt:materialize');return this.materialize(player,p,known,request.renderId);});
   const settled=()=>{release();if(probe)this.probes.delete(key);};
   operation.then(settled,settled);
   const v=await bounded(()=>operation,remaining());
   const result=ready(v);
   if(result.http!==404){recordSuccess(key);for(const [c,t] of tickets)finish(c,t,'success');}
   else for(const [c,t] of tickets)finish(c,t,'business');
   return result;
  }catch(e){
   const code=classify(e),technical=Object.hasOwn(recoveryPolicies,code),dep=dependency(code,e);observe('materialize',dep);
   for(const [c,t,name] of tickets)finish(c,t,technical&&name===dep?'technical':'business');
   recordFailure(key,code,e?.recovery);
   return fallback(code,e?.recovery);
  }
 }
}
