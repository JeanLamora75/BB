import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
for(const versions of [['V2X','V2X'],['V2X','V1']]){
 test('seed 54 low budget full match '+versions.join('/'),()=>{
  try{
   const result=simulateMatch([TEAMS[0],TEAMS[1]],['A','B'],54,0,undefined,15,undefined,{versions,v2Budgets:[1000,1000]});
   assert.ok(result);
  }catch(error){
   console.error('seed54 failure',JSON.stringify({versions,phase:error.phase,step:error.step,turn:error.v2xDiagnostics?.at(-1),score:error.partial?.score,turns:error.partial?.turns}));throw error;
  }
 });
}
