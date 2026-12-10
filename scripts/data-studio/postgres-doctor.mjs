import { lstat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { distribution, runtimePaths } from './postgres-contract.mjs';
import { inspectRuntime } from './doctor-core.mjs';
export async function diagnose(){
  const {root}=runtimePaths();
  try{await lstat(join(dirname(root),'.bb-data-studio-runtime'));return {blocked:true,code:'BB-PG-MIGRATE'};}catch(e){if(e.code!=='ENOENT')throw e;}
  return inspectRuntime(root,distribution);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await diagnose();console.log(JSON.stringify(result));if(result.blocked)process.exitCode=1;
}
