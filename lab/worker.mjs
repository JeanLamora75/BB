import {labManifest} from '/dist/lab/config.js';
import {simulateMatch} from '/dist/ai/match.js';
import {exportMatch} from '/dist/export/match.js';
import {matchFingerprints} from '/dist/export/hash.js';
import {validateReplay} from '/dist/replay/replay.js';
self.onmessage=async({data})=>{
 let manifest;
 try{
  manifest=labManifest(data.config);
  const started=performance.now();
  const result=simulateMatch(manifest.teams,manifest.config.levels,manifest.config.seed,manifest.config.receiver,progress=>self.postMessage({type:'progress',progress}),manifest.config.turnsPerHalf,undefined,manifest.config.versions?{versions:manifest.config.versions,...(manifest.config.v2Budgets?{v2Budgets:manifest.config.v2Budgets}:{})}:undefined);
  const simulated=performance.now();
  self.postMessage({type:'finalizing'});
  validateReplay(result.replay);
  const ex=exportMatch(result),fingerprints=await matchFingerprints(result);
  self.postMessage({type:'success',result,ex,fingerprints,timing:{simulationMs:simulated-started,workerMs:performance.now()-started,sentAt:performance.timeOrigin+performance.now()}});
 }catch(e){self.postMessage({type:'failure',failure:{schema:'bb-lab-failure-v1',status:'failure',config:manifest?.config??data.config??null,error:String(e),partial:e.partial??null,diagnostics:e.diagnostics??[],v2Diagnostics:e.v2Diagnostics??[],v2xDiagnostics:e.v2xDiagnostics??[],v2xBonusDiagnostics:e.v2xBonusDiagnostics??[]}});}
};
