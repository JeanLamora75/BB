import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {failure} from './por05-contract.mjs';
import {readCustom,customVariant} from './por05-images.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
export class NativeBridge{
 constructor({cacheRoot,python=process.env.BB_PORTRAIT_PYTHON||(process.platform==='win32'?'python':'python3'),maxQueue=64,queueMs=1000}){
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
  const child=spawn(this.python,['-u','-m','scripts.portraits.v2.por05_bridge',this.cacheRoot],{cwd:root,stdio:['pipe','pipe','pipe'],windowsHide:true});
  this.child=child;child.stderr.resume();
  const broken=()=>{if(this.child!==child)return;this.child=null;child.kill();const j=this.active;this.active=null;if(j){clearTimeout(j.watchdog);j.reject(failure('RENDER_FAILED'));}this.dispatch();};
  child.on('error',broken);child.on('exit',broken);child.stdin.on('error',broken);
  const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{
   if(this.child!==child||!this.active)return;
   let v;try{if(line.length>12*1024*1024)throw Error();v=JSON.parse(line);if(!v||typeof v!=='object')throw Error();}catch{return broken();}
   const j=this.active;this.active=null;clearTimeout(j.watchdog);
   if(v.error)j.reject(failure(v.error));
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
export function nativeDependencies({bridge,customRoot,contextFor,compositionMode='production'}){
 if(typeof contextFor!=='function')throw TypeError('Authoritative context required');
 async function request(player){return {config:player.portrait_config,context:await contextFor(player),mode:compositionMode};}
 return {
  async inspect(player,p,renderId){
   if(player.portrait_path!=null)return {associated:false,revision:player.revision};
   return bridge.call({action:'inspect',request:await request(player),profile:p,renderId});
  },
  async materialize(player,p,known,renderId){
   if(player.portrait_path!=null)return customVariant(await readCustom(customRoot,player.portrait_path),p);
   return bridge.call({action:'render',request:await request(player),profile:p,renderId});
  }
 };
}
