import {portraitPythonExecutable} from './python-runtime.mjs';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {failure,hash,profileKey} from './por05-contract.mjs';
import {readCustom,customVariant} from './por05-images.mjs';
import {readL3} from './por05-l3.mjs';
import {persistentAssociations} from './por05-associations.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
export class NativeBridge{
 constructor({cacheRoot,python=portraitPythonExecutable(root),maxQueue=64,queueMs=1000}){
  if(!cacheRoot)throw Error('Dedicated POR04 cache required');
  Object.assign(this,{cacheRoot,python,maxQueue,queueMs,queue:[],active:null,child:null,closed:false});
 }
 call(packet){
  if(this.closed||this.queue.length>=this.maxQueue)return Promise.reject(failure('SERVICE_BUSY'));
  return new Promise((resolve,reject)=>{
   const job={packet,resolve,reject};
   job.timer=setTimeout(()=>{const i=this.queue.indexOf(job);if(i>=0){this.queue.splice(i,1);reject(failure('SERVICE_BUSY'));}},this.queueMs);
   this.queue.push(job);this.dispatch();
  });
 }
 launch(){
  const child=spawn(this.python,['-B','-u','-c','import sys,runpy; sys.path.insert(0,sys.argv.pop(1)); runpy.run_module(sys.argv.pop(1),run_name="__main__",alter_sys=True)',root,'scripts.portraits.v2.por05_bridge',this.cacheRoot],{cwd:root,stdio:['pipe','pipe','pipe'],windowsHide:true});
  this.child=child;child.stderr.resume();
  const broken=()=>{if(this.child!==child)return;this.child=null;child.kill();const j=this.active;this.active=null;if(j){clearTimeout(j.watchdog);j.reject(failure('RENDER_FAILED'));}this.dispatch();};
  child.on('error',broken);child.on('exit',broken);child.stdin.on('error',broken);
  const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{
   if(this.child!==child||!this.active)return;
   let v;try{if(line.length>12*1024*1024)throw Error();v=JSON.parse(line);if(!v||typeof v!=='object')throw Error();}catch{return broken();}
   const j=this.active;this.active=null;clearTimeout(j.watchdog);
   if(v.error){const e=failure(v.error);if(['python','cache'].includes(v.dependency))e.dependency=v.dependency;if(typeof v.diagnostic==='string'&&v.diagnostic.length<=350&&/^[A-Z0-9_]+(?::[A-Za-z0-9_./-]+){0,2}$/.test(v.diagnostic))e.diagnostic=v.diagnostic;j.reject(e);}
   else{if(v.bytes)v.bytes=Buffer.from(v.bytes,'base64');j.resolve(v);}
   this.dispatch();
  });
 }
 dispatch(){
  if(this.closed||this.active||!this.queue.length)return;
  const j=this.queue.shift();clearTimeout(j.timer);this.active=j;
  if(!this.child)this.launch();
  j.watchdog=setTimeout(()=>{if(this.active===j)this.child?.kill();},30000);
  this.child.stdin.write(JSON.stringify(j.packet)+'\n');
 }
 close(){
  this.closed=true;
  for(const j of this.queue.splice(0)){clearTimeout(j.timer);j.reject(failure('SERVICE_BUSY'));}
  if(this.active){clearTimeout(this.active.watchdog);this.active.reject(failure('SERVICE_BUSY'));this.active=null;}
  const child=this.child;this.child=null;child?.kill();
 }
}
export function nativeDependencies({bridge,customRoot,contextFor,compositionMode='production',resourceEpochFor,associationSecret,maxAssociations=4096}){
 if(typeof contextFor!=='function')throw TypeError('Authoritative context required');
 // Only trusted, previously projected associations; never trust a caller's renderId.
 // No image bytes stored. The caller must attest an immutable resource epoch.
 if(!Number.isInteger(maxAssociations)||maxAssociations<1||maxAssociations>4096)throw TypeError('Invalid association bound');
 const associations=new Map();
 const inspected=new WeakMap();
 const persistent=persistentAssociations({cacheRoot:bridge.cacheRoot,secret:associationSecret,maxEntries:maxAssociations});
 async function request(player){
  const config=structuredClone(player.portrait_config);
  const context=structuredClone(await contextFor(structuredClone(player)));
  if(!context||typeof context!=='object'||Array.isArray(context)||Object.entries(context).some(([k,v])=>!['position','team_primary','team_secondary','helmet_visible'].includes(k)||typeof v!=='string'))throw failure('INVALID_CONFIG');
  return {config,context,mode:compositionMode};
 }
 function retain(v,packet,key,player,p){inspected.set(v,{packet,key,player,profile:profileKey(p)});return v;}
 async function associationKey(player,packet,p){
  if(typeof resourceEpochFor!=='function')return null;
  const epoch=await resourceEpochFor(player);
  if(typeof epoch!=='string'||!epoch||epoch.length>1024)return null;
  return hash(Buffer.from(JSON.stringify([epoch,packet,profileKey(p)])));
 }
 async function remember(key,v,persist=true){
  if(!key||v.associated!==true||! /^[a-f0-9]{64}$/.test(v.renderId)||! /^[a-f0-9]{64}$/.test(v.revision))return;
  associations.delete(key);associations.set(key,{renderId:v.renderId,revision:v.revision});
  while(associations.size>maxAssociations)associations.delete(associations.keys().next().value);
  if(persist&&persistent)await persistent.put(key,{renderId:v.renderId,revision:v.revision});
 }
 return {
  async inspect(player,p,renderId,control){
   if(player.portrait_path!=null){
    // No encoding during inspection or metadata. The current authorized source
    // is the only reconstruction candidate; exact renderId verified after encoding.
    return {associated:false,customCandidate:true,revision:player.revision};
   }
   const packet=await request(player),key=control?.epoch!==undefined? (control.epoch?hash(Buffer.from(JSON.stringify([control.epoch,packet,profileKey(p)]))):null):await associationKey(player,packet,p);
   const known=key&&(associations.get(key)??await persistent?.get(key));
   if(known&&(!renderId||renderId===known.renderId)){
    const bytes=await readL3(bridge.cacheRoot,known.renderId,p);
    if(bytes){await remember(key,{...known,associated:true},false);return retain({...known,associated:true,bytes},packet,key,player,p);}
   }
   const run=()=>bridge.call({action:'inspect',request:packet,profile:p,renderId});
   const v=await (control?control.native(run):run());
   await remember(key,v);return retain(v,packet,key,player,p);
  },
  resourceEpochFor,
  async customSourceFor(player){try{const bytes=await readCustom(customRoot,player.portrait_path);return {epoch:hash(bytes),bytes};}catch(e){return {epoch:'error:'+e.code,code:e.code};}},
  async materialize(player,p,known,renderId){
   if(player.portrait_path!=null){
    if(known?.customSource?.code)throw failure(known.customSource.code);
    const v=await customVariant(known?.customSource?.bytes??await readCustom(customRoot,player.portrait_path),p);
    return v;
   }
   const prior=known&&inspected.get(known);
   if(prior&&(prior.player!==player||prior.profile!==profileKey(p)))throw failure('INVALID_CONFIG');
   const packet=prior?.packet??await request(player),key=prior?prior.key:await associationKey(player,packet,p);
   // Bind materialization to the exact projection, including the resource revision.
   const expected=renderId??known?.renderId;
   const v=await bridge.call({action:'render',request:packet,profile:p,renderId:expected});
   if(expected&&(v.associated!==true||v.renderId!==expected))throw failure('RESOURCE_UNAVAILABLE');
   await remember(key,v);return v;
  }
 };
}
