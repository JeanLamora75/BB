import { pathToFileURL } from 'node:url';
import { distribution, runtimePaths } from './postgres-contract.mjs';
import { inspectRuntime } from './doctor-core.mjs';
export const diagnose=()=>inspectRuntime(runtimePaths().root,distribution);
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await diagnose();console.log(JSON.stringify(result));if(result.blocked)process.exitCode=1;
}
