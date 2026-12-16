import {performance} from 'node:perf_hooks';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validatePortraitWrite} from './portrait-write-contract.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const fail=(code,status=400)=>{throw Object.assign(Error(code),{status,code});};
export async function portraitGeneration(action,data,{experimental=false}={}){
 if(!data||typeof data!=='object'||Array.isArray(data))fail('INVALID_REQUEST');
 const allowed=action==='catalogue'?['race','gender']:action==='generate'?['race','gender','existing','replace']:['race','gender','config'];
 if(Object.keys(data).some(k=>!allowed.includes(k)))fail('INVALID_REQUEST');
 if(!['human','orc','elf','dwarf'].includes(data.race)||!['male','female'].includes(data.gender))fail('INVALID_IDENTITY');
 if(action==='validate'&&!experimental){
  if(!data.config||typeof data.config!=='object'||Array.isArray(data.config))fail('INVALID_STRUCTURE');
  const config=await validatePortraitWrite({race_id:data.race,gender:data.gender,portrait_config:data.config,portrait_path:null},null,{normalize:false});
  return {ok:true,config};
 }
 if(action==='generate'&&(typeof data.existing!=='boolean'||typeof data.replace!=='boolean'||data.existing!==data.replace))fail('EXPLICIT_REPLACEMENT_REQUIRED');
 if(['validate','preview','verify-composition'].includes(action)&&(!data.config||typeof data.config!=='object'||Array.isArray(data.config)))fail('INVALID_STRUCTURE');
 const payload=JSON.stringify({action,race:data.race,gender:data.gender,config:data.config,mode:experimental?'qualification':'production'});
 return new Promise((resolve,reject)=>{
  const started=performance.now();
  const child=spawn(process.env.BB_PORTRAIT_PYTHON||(process.platform==='win32'?'python':'python3'),['-B','-c','import sys,runpy; sys.path.insert(0,sys.argv.pop(1)); runpy.run_module(sys.argv.pop(1),run_name="__main__",alter_sys=True)',root,'scripts.portraits.v2.por02.studio_generation'],{cwd:root,stdio:['pipe','pipe','ignore'],windowsHide:true});
  let output='',settled=false;
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);console.info(JSON.stringify({event:'portrait-generation-timing',action,race:data.race,gender:data.gender,elapsedMs:Math.round(performance.now()-started),ok:!error}));error?reject(error):resolve(value);};
  const unavailable=()=>Object.assign(Error('PORTRAIT_GENERATOR_UNAVAILABLE'),{status:503});
  const timer=setTimeout(()=>{child.kill();finish(unavailable());},30000);
  child.on('error',()=>finish(unavailable()));child.stdin.on('error',()=>finish(unavailable()));
  child.stdout.on('data',chunk=>{output+=chunk;if(Buffer.byteLength(output)>1048576){child.kill();finish(unavailable());}});
  child.on('close',code=>{if(code!==0)return finish(unavailable());try{const result=JSON.parse(output);if(result.ok===false)return finish(Object.assign(Error(result.code),{code:result.code,status:result.code==='COMPOSITION_FAILED'?503:400}));finish(null,result);}catch{finish(unavailable());}});
  child.stdin.end(payload);
 });
}
