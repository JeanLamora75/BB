import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {projectReferenceActivation} from '../dist/ai/v3/projection.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=()=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],ballCell:cell(7,7),rerolls:[0,0]});
test('V3 end turn projection preserves source and score',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const r=projectReferenceActivation(d,{kind:'end-turn',reason:'choice'},{half:2,turnsPerHalf:8,turns:[8,8],score:[1,0]});
 assert.equal(r.complete,true);assert.equal(r.completedMass,1);
 assert.equal(r.outcomes[0].result.matchTerminal,true);
 assert.deepEqual(r.outcomes[0].result.matchContext.score,[1,0]);
 assert.equal(JSON.stringify(d.replayView()),before);
});
test('V3 movement projection enumerates dodge outcomes without mutating source',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const to=cell(11,7);
 const r=projectReferenceActivation(d,{kind:'move',actor:1,destination:to,steps:[{kind:'step',to}],spent:1,success:2/3,hasBall:false},{half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]});
 assert.equal(r.complete,true);
 assert.ok(Math.abs(r.completedMass-1)<1e-9);
 assert.ok(r.outcomes.some(o=>o.result.execution.reason==='turnover'));
 assert.ok(r.outcomes.some(o=>o.result.execution.reason==='completed'));
 assert.equal(JSON.stringify(d.replayView()),before);
});

import {referencePolicyForMatch} from '../dist/ai/v3/reactive.js';
import {expectedReferenceValue} from '../dist/ai/v3/evaluation.js';
test('V3 aggregation preserves probability, expected value and replay coverage',()=>{
 const d=drive(),before=JSON.stringify(d.replayView()),to=cell(11,7);
 const match={half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]};
 const action={kind:'move',actor:1,destination:to,steps:[{kind:'step',to}],spent:1,success:2/3,hasBall:false};
 const merged=projectReferenceActivation(d,action,match);
 const raw=projectReferenceActivation(d,action,match,referencePolicyForMatch(match));
 assert.equal(merged.complete,true);assert.equal(raw.complete,true);
 assert.equal(merged.replays,raw.replays);assert.equal(merged.draws,raw.draws);
 assert.ok(Math.abs(merged.completedMass-raw.completedMass)<1e-9);
 assert.ok(merged.outcomes.length<raw.outcomes.length);
 const a=expectedReferenceValue(merged,0),b=expectedReferenceValue(raw,0);
 assert.equal(a.complete,true);assert.equal(b.complete,true);
 assert.ok(Math.abs(a.value-b.value)<1e-9);
 assert.equal(JSON.stringify(d.replayView()),before);
});

import {streamReferenceValue} from '../dist/ai/v3/evaluation.js';
test('V3 streaming preserves expected value and replay coverage',()=>{
 const d=drive(),to=cell(11,7),before=JSON.stringify(d.replayView());
 const match={half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]};
 const action={kind:'move',actor:1,destination:to,steps:[{kind:'step',to}],spent:1,success:2/3,hasBall:false};
 const retained=projectReferenceActivation(d,action,match);
 const expected=expectedReferenceValue(retained,0),streamed=streamReferenceValue(d,action,match);
 assert.equal(streamed.complete,true);assert.equal(expected.complete,true);
 assert.equal(streamed.replays,retained.replays);
 assert.ok(Math.abs(streamed.knownMass-expected.knownMass)<1e-9);
 assert.ok(Math.abs(streamed.value-expected.value)<1e-9);
 assert.equal(JSON.stringify(d.replayView()),before);
});
