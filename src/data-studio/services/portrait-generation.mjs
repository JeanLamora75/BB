import {performance} from 'node:perf_hooks';
import {availableParallelism, totalmem} from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validatePortraitWrite} from './portrait-write-contract.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const fail=(code,status=400)=>{throw Object.assign(Error(code),{status,code});};
const python=()=>process.env.BB_PORTRAIT_PYTHON||(process.platform==='win32'?'python':'python3');
const bootstrap='import sys,runpy; sys.path.insert(0,sys.argv.pop(1)); runpy.run_module(sys.argv.pop(1),run_name="__main__",alter_sys=True)';
const moduleName='scripts.portraits.v2.por02.studio_generation';
const unavailable=()=>Object.assign(Error('PORTRAIT_GENERATOR_UNAVAILABLE'),{status:503,code:'PORTRAIT_GENERATOR_UNAVAILABLE'});
const resultError=result=>Object.assign(Error(result.code),{code:result.code,status:result.code==='COMPOSITION_FAILED'?503:400});

// Private, lazy, serial JSONL worker. No database access.
export function createPortraitGenerationSession(spawnChild=()=>spawn(python(),['-B','-u','-X','utf8','-c',bootstrap,root,moduleName,'--batch'],{cwd:root,stdio:['pipe','pipe','ignore'],windowsHide:true})){
 let child=null,active=null,closed=false,output='',tail=Promise.resolve(),queued=0,requests=0;
 const stop=()=>{
  closed=true;
  if(active){const request=active;active=null;clearTimeout(request.timer);request.reject(unavailable());}
  if(child){child.stdin.destroy();child.kill();}
 };
 const start=()=>{
  child=spawnChild();
  child.on('error',stop);child.on('close',stop);child.stdin.on('error',stop);
  child.stdout.on('error',stop);
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk=>{
   if(closed)return;
   if(!active)return stop();
   output+=chunk;
   if(Buffer.byteLength(output)>3145728)return stop();
   const end=output.indexOf('\n');
   if(end<0)return;
   // Exactly one response per in-flight request.
   if(output.slice(end+1).length)return stop();
   let result;
   try{result=JSON.parse(output.slice(0,end));}catch{return stop();}
   if(!result||typeof result.ok!=='boolean'||(result.ok===false&&typeof result.code!=='string'))return stop();
   const request=active;active=null;output='';clearTimeout(request.timer);
   console.info(JSON.stringify({event:'portrait-batch-timing',action:request.action,workerPid:child.pid,requestNumber:++requests,elapsedMs:Math.round(performance.now()-request.started),ok:result.ok,timing:result.timing}));
   result.ok?request.resolve(result):request.reject(resultError(result));
  });
 };
 const request=(payload,action)=>{
  if(closed||queued>=4||Buffer.byteLength(payload)>262144)return Promise.reject(unavailable());
  queued++;
  const result=tail.then(()=>new Promise((resolve,reject)=>{
   if(closed)return reject(unavailable());
   if(!child)start();
   active={resolve,reject,action,started:performance.now(),timer:setTimeout(stop,30000)};
   try{child.stdin.write(payload+'\n');}catch{stop();}
  }));
  tail=result.catch(()=>{});
  return result.finally(()=>{queued--;});
 };
 return {request,close:stop,get closed(){return closed;}};
}

export async function portraitGeneration(action,data,{experimental=false,session=null}={}){
 if(!data||typeof data!=='object'||Array.isArray(data))fail('INVALID_REQUEST');
 const allowed=['catalogue','catalogue-reference'].includes(action)?['race','gender']:action==='generate'?['race','gender','existing','replace']:['race','gender','config'];
 if(Object.keys(data).some(k=>!allowed.includes(k)))fail('INVALID_REQUEST');
 if(!['human','orc','elf','dwarf'].includes(data.race)||!['male','female'].includes(data.gender))fail('INVALID_IDENTITY');
 if(action==='validate'&&!experimental){
  if(!data.config||typeof data.config!=='object'||Array.isArray(data.config))fail('INVALID_STRUCTURE');
  const config=await validatePortraitWrite({race_id:data.race,gender:data.gender,portrait_config:data.config,portrait_path:null},null,{normalize:false});
  return {ok:true,config};
 }
 if(action==='generate'&&(typeof data.existing!=='boolean'||typeof data.replace!=='boolean'||data.existing!==data.replace))fail('EXPLICIT_REPLACEMENT_REQUIRED');
 if(['validate','validate-production','preview','verify-composition','compose-master'].includes(action)&&(!data.config||typeof data.config!=='object'||Array.isArray(data.config)))fail('INVALID_STRUCTURE');
 const payload=JSON.stringify({action,race:data.race,gender:data.gender,config:data.config,mode:experimental?'qualification':'production'});
 if(session){
  if(experimental||!['generate','verify-composition','compose-master','validate-production','catalogue-reference'].includes(action))fail('INVALID_REQUEST');
  return session.request(payload,action);
 }
 return new Promise((resolve,reject)=>{
  const started=performance.now();
  const child=spawn(process.env.BB_PORTRAIT_PYTHON||(process.platform==='win32'?'python':'python3'),['-B','-c','import sys,runpy; sys.path.insert(0,sys.argv.pop(1)); runpy.run_module(sys.argv.pop(1),run_name="__main__",alter_sys=True)',root,'scripts.portraits.v2.por02.studio_generation'],{cwd:root,stdio:['pipe','pipe','ignore'],windowsHide:true});
  let output='',settled=false;
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);console.info(JSON.stringify({event:'portrait-generation-timing',action,race:data.race,gender:data.gender,elapsedMs:Math.round(performance.now()-started),ok:!error}));error?reject(error):resolve(value);};
  const unavailable=()=>Object.assign(Error('PORTRAIT_GENERATOR_UNAVAILABLE'),{status:503});
  const timer=setTimeout(()=>{child.kill();finish(unavailable());},30000);
  child.on('error',()=>finish(unavailable()));child.stdin.on('error',()=>finish(unavailable()));
  child.stdout.on('data',chunk=>{output+=chunk;if(Buffer.byteLength(output)>3145728){child.kill();finish(unavailable());}});
  child.on('close',code=>{if(code!==0)return finish(unavailable());try{const result=JSON.parse(output);if(result.ok===false)return finish(Object.assign(Error(result.code),{code:result.code,status:result.code==='COMPOSITION_FAILED'?503:400}));finish(null,result);}catch{finish(unavailable());}});
  child.stdin.end(payload);
 });
}

// Lifetime is the Studio server; a failed child is never replayed implicitly.
export function createReusablePortraitGenerationSession(factory=createPortraitGenerationSession){
 let worker=null,closed=false;
 return {
  request(payload,action){
   if(closed)return Promise.reject(unavailable());
   if(!worker||worker.closed)worker=factory();
   return worker.request(payload,action);
  },
  close(){closed=true;worker?.close();}
 };
}
// Internal IPC only: never expose this action at the HTTP workshop boundary.
export function generatePortraitMasters(session,{race,gender,count,stage}){
 if(!session||!['human','orc','elf','dwarf'].includes(race)||gender!=='male'||!Number.isSafeInteger(count)||count<1||count>8||typeof stage!=='string')fail('INVALID_REQUEST');
 return session.request(JSON.stringify({action:'generate-master-batch',race,gender,count,stage,mode:'production'}),'generate-master-batch');
}

// Private pool for Studio drafts. Each Python process owns a bounded native
// image cache; no mutable Python/Pillow objects are shared across processes.
// Leave capacity for Node/PostgreSQL/UI and avoid unbounded Windows processes.
export function portraitPoolSize(cpus=availableParallelism(),memory=totalmem()){
 return Math.max(1,Math.min(4,cpus-1,Math.floor(memory/(2*1024**3))));
}
export function createPortraitGenerationPool({size=portraitPoolSize(),factory=createReusablePortraitGenerationSession}={}){
 if(!Number.isSafeInteger(size)||size<1||size>4)fail('INVALID_REQUEST');
 const slots=[];
 let closed=false;
 const add=()=>{const slot={worker:factory(),pending:0};slots.push(slot);return slot;};
 const call=async(slot,payload,action)=>{
  slot.pending++;
  try{return await slot.worker.request(payload,action);}
  finally{slot.pending--;}
 };
 return {
  parallelism:size,
  async request(payload,action){
   if(closed)throw unavailable();
   if(!slots.length)add();
   if(action==='catalogue-reference'){
    const {gender}=JSON.parse(payload);
    // Every resident cache must observe the male reference check before the
    // next draft/confirmation. A newly allocated process does its full
    // manifest verification on its first composition. No extra cold process.
    if(gender==='male'){
     const results=await Promise.allSettled(slots.map(slot=>call(slot,payload,action)));
     const first=results[0];
     if(first.status!=='fulfilled')throw first.reason;
     for(const result of results){
      if(result.status!=='fulfilled')throw result.reason;
      if(JSON.stringify(result.value)!==JSON.stringify(first.value))throw Object.assign(Error('GRAPHIC_REFERENCE_CHANGED'),{code:'GRAPHIC_REFERENCE_CHANGED',status:409});
     }
     return first.value;
    }
    return call(slots[0],payload,action);
   }
   if(action!=='generate-master-batch')return call(slots[0],payload,action);
   // Reuse idle warm workers before allocating another. Only one active
   // composition request per slot in normal draft scheduling.
   let slot=slots.find(s=>!s.pending);
   if(!slot&&slots.length<size)slot=add();
   if(!slot)slot=slots.reduce((a,b)=>a.pending<=b.pending?a:b);
   if(slot.pending>=4)throw unavailable();
   return call(slot,payload,action);
  },
  close(){closed=true;for(const slot of slots)slot.worker.close();}
 };
}
