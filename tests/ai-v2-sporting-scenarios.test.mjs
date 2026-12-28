import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,coords} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {evaluateSportingState} from '../dist/ai/v2/sporting-evaluation.js';
import {compareConsequences} from '../dist/ai/v2/action-evaluation.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,dodgeUsed:false,leapUsed:false,player:{profile:{ma:6,st:3,ag:3,av:8,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,19,3),unit(16,1,24,12)],match:{half:1,turnsPerHalf:8,turns:[5,5],score:[0,0]},blocked:false,closed:false,landing:false,scorer:null,turnover:false,bonus:false,bonusEligible:[],activation:null,used:[],blitzDone:false,teamRerollAvailable:false,weather:'nice'});
const evaluate=(v,budget=null)=>evaluateSportingState(v,budget===null?null:new TacticalSnapshotSession(v,new SearchBudget(budget)).snapshot(v.players[0].cell),{reference:0});
test('deep receiver is a meaningful alternative only while transfer remains available',()=>{
 const v=view(),a=evaluate(v);
 assert.ok(a.teams[0].receiver>0);
 v.used=['pass','handoff'];const b=evaluate(v);
 assert.equal(b.teams[0].receiver,0);assert.ok(a.value>b.value);
});
test('open wing and surrounded carrier have different geometric scoring access',()=>{
 const v=view();v.players=[unit(0,0,10,7),unit(16,1,12,7),unit(17,1,8,7),unit(18,1,10,5),unit(19,1,10,9)];
 const blocked=evaluate(v,0);
 v.players[0].cell=cell(9,1);
 const wing=evaluate(v,0);
 assert.ok(wing.scoring.teams[0].openGoalDistance<blocked.scoring.teams[0].openGoalDistance);
 assert.ok(wing.teams[0].corridor>blocked.teams[0].corridor);
});
test('mirror and fixed reference preserve value without mutating state',()=>{
 const v=view(),before=JSON.stringify(v),a=evaluate(v);
 const mirror={...v,attackX:0,players:v.players.map(p=>{const [x,y]=coords(p.cell);return {...p,cell:cell(25-x,y)}})};
 assert.equal(evaluate(mirror).value,a.value);
 assert.equal(evaluateSportingState(v,null,{reference:1}).value,-a.value);
 assert.equal(JSON.stringify(v),before);
});
test('last turn and opponent scoring threat',()=>{
 const v=view();v.match.turns=[7,7];v.players[0].cell=cell(23,7);
 const near=evaluate(v,10000);assert.ok(near.teams[0].immediate>0);
 v.ball={kind:'held',player:16};v.players[2].cell=cell(2,7);
 assert.ok(evaluate(v,10000).value<near.value);
});
test('supplied tactical retreat outcome may beat end turn; missing mass blocks winner',()=>{
 const v=view(),baseline=evaluate(v),retreat={...v,players:v.players.map(p=>p.id===0?{...p,cell:cell(9,1)}:p)};
 const success=evaluate(retreat,0);
 const failure=evaluate({...v,ball:{kind:'held',player:16}});
 const end=evaluate({...v,side:1,attackX:0});
 const action={kind:'move'},endAction={kind:'end-turn',reason:'choice'};
 const inputs=[{action,outcomes:[{probability:.9,evaluation:success},{probability:.1,evaluation:failure}]},{action:endAction,outcomes:[{probability:1,evaluation:end}]}];
 const r=compareConsequences(baseline,inputs);
 assert.ok(Math.abs(r.evaluations[0].expected-(.9*success.value+.1*failure.value))<1e-9);
 assert.equal(r.complete,true);
 assert.equal(compareConsequences(baseline,[{action,outcomes:inputs[0].outcomes.slice(0,1)},inputs[1]]).best,null);
});
