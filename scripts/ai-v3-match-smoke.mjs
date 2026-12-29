import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import assert from 'node:assert/strict';
const seed=1,start=performance.now();
try{
 const result=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],seed,0,p=>console.log(JSON.stringify({event:'progress',...p,elapsedMs:Math.round(performance.now()-start)})),8,undefined,{versions:['V3','V1']});
 assert.deepEqual(result.aiVersions,['V3','V1']);
 assert.equal(result.turns.length,2);
 console.log(JSON.stringify({event:'complete',seed,score:result.score,turns:result.turns,steps:result.steps,elapsedMs:Math.round(performance.now()-start)}));
}catch(e){
 console.error(JSON.stringify({event:'failure',message:e.message,phase:e.phase,step:e.step,score:e.partial?.score,turns:e.partial?.turns}));
 throw e;
}
