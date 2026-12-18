import {portraitPythonExecutable} from '../../portraits/python-runtime.mjs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const fail=(code,status=400)=>{throw Object.assign(Error(code),{status,code});};
export async function validatePortraitWrite(current,previous,{normalize=false,readPermanent}={}){
 const fields=['portrait_config','portrait_path','race_id','gender'];
 if(previous&&fields.every(k=>isDeepStrictEqual(current[k]??null,previous[k]??null)))return current.portrait_config;
 if(current.portrait_config!=null&&current.portrait_path!=null)fail('AMBIGUOUS_MODE');
 const permanentPaths=[];
 if(current.portrait_path!=null){
  if(typeof current.portrait_path!=='string'||/(^|[\\/])cache([\\/]|$)/i.test(current.portrait_path))fail('UNREGISTERED_PERMANENT_PORTRAIT');
  await readPermanent(current.portrait_path);
  permanentPaths.push(current.portrait_path);
 }
 if(current.portrait_config==null&&previous?.portrait_config==null)return null;
 const pick=p=>p&&Object.fromEntries(fields.map(k=>[k,p[k]??null]));
 const payload=JSON.stringify({current:pick(current),previous:pick(previous),normalize,permanentPaths});
 if(Buffer.byteLength(payload)>262144)fail('PORTRAIT_PAYLOAD_TOO_LARGE');
 const result=await new Promise((resolve,reject)=>{
  const child=spawn(portraitPythonExecutable(root),['-B','-c','import sys,runpy; sys.path.insert(0,sys.argv.pop(1)); runpy.run_module(sys.argv.pop(1),run_name="__main__",alter_sys=True)',root,'scripts.portraits.v2.por01.write_validation'],{cwd:root,stdio:['pipe','pipe','pipe'],windowsHide:true});
  let output='',settled=false;
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve(value);};
  const unavailable=()=>Object.assign(Error('PORTRAIT_VALIDATOR_UNAVAILABLE'),{status:503});
  const timer=setTimeout(()=>{child.kill();finish(unavailable());},30000);
  child.on('error',()=>finish(unavailable()));
  child.stdin.on('error',()=>finish(unavailable()));
  child.stderr.resume();
  child.stdout.on('data',chunk=>{output+=chunk;if(output.length>262144){child.kill();finish(unavailable());}});
  child.on('close',code=>{if(code!==0)return finish(unavailable());try{finish(null,JSON.parse(output));}catch{finish(unavailable());}});
  child.stdin.end(payload);
 });
 if(!Array.isArray(result.errors))fail('PORTRAIT_VALIDATOR_UNAVAILABLE',503);
 if(result.errors.length)fail(result.errors[0].code);
 return result.config;
}
