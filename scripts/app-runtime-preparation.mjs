import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {spawn} from 'node:child_process';

// Match the portable runtime preference already used by the Data Studio.
export function selectPortraitPython(root,{platform=process.platform,env=process.env,exists=existsSync}={}){
  if(env.BB_PORTRAIT_PYTHON)return env.BB_PORTRAIT_PYTHON;
  if(platform!=='win32')return 'python3';
  return [join(root,'python','python.exe'),join(root,'.bb-portrait-runtime','python-3.12.10-gfx-v2-h04-studio-amd64','python.exe')].find(exists)??null;
}
function runNode(args,{root,signal}){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,args,{cwd:root,signal,windowsHide:true,stdio:'inherit'});
    child.once('error',reject);
    child.once('exit',(code,termination)=>code===0&&!termination?resolve():reject(Object.assign(Error('WORLD_BUILD_FAILED'),{code:'WORLD_BUILD_FAILED'})));
  });
}

// Same two operations as package.json build:world, with no external pnpm/PATH
// dependency. The locked, locally installed TypeScript compiler is required.
export async function prepareWorld(root,{signal,run=runNode,exists=existsSync,progress=()=>{}}={}){
  if(signal?.aborted)return;
  progress('Verification du compilateur World Map');
  const compiler=join(root,'node_modules','typescript','bin','tsc');
  if(!exists(compiler))throw Object.assign(Error('WORLD_COMPILER_MISSING'),{code:'WORLD_COMPILER_MISSING'});
  progress('Compilation TypeScript World Map');
  await run([compiler,'-p','tsconfig.json','--noEmitOnError'],{root,signal});
  if(signal?.aborted)return;
  progress('Preparation de la presentation World Map');
  await run([join(root,'scripts','world','runtime','build-presentation.mjs')],{root,signal});
}
