import test from 'node:test';
import assert from 'node:assert/strict';
import {anticipationEvaluationKey} from '../dist/ai/v2/anticipation-evaluation.js';
import {anticipationDiagnostics} from '../dist/ai/v2/anticipation-diagnostics.js';
const o={view:{side:0,match:{half:1,turns:[2,1],score:[0,0]}},bribes:[0,0],rerolls:[1,1],matchTerminal:false,scoreIncludesDriveTouchdown:true};
test('cache key distinguishes evaluator inputs and allowance',()=>{
 const key=anticipationEvaluationKey(o,0,10);
 assert.equal(key,anticipationEvaluationKey(structuredClone(o),0,10));
 for(const k of [anticipationEvaluationKey(o,1,10),anticipationEvaluationKey(o,0,11),anticipationEvaluationKey({...o,bribes:[1,0]},0,10),anticipationEvaluationKey({...o,matchTerminal:true},0,10)])assert.notEqual(k,key);
});
test('coverage excludes omitted probability without normalization',()=>{
 const action={kind:'end-turn',reason:'choice'};
 const leaf={kind:'leaf',reason:'terminal',mass:.75,depth:1,outcome:null};
 const root={kind:'decision',mass:1,depth:0,omittedActions:0,alternatives:[{kind:'chance',action,mass:1,depth:0,branches:[{probability:.75,node:leaf}],omittedMass:.25,frontierOmittedMass:.1,drawOmittedMass:.05,pendingMass:.1}]};
 const interval={lower:0,upper:0};
 const e={interval,reason:'decision',exact:false,alternatives:[{action,interval,omittedProbability:.25,branches:[{interval,reason:'terminal-score',exact:true,alternatives:[]}]}]};
 const d=anticipationDiagnostics(root,e,{lower:-1,upper:1});
 assert.deepEqual(d.strategies[0].coverage,{lower:.75,upper:.75});
 assert.equal(d.strategies[0].rootOmittedProbability,.25);
 assert.equal(d.tree.leaves,1);
});
