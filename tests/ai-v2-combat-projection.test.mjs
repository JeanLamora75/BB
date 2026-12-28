import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {projectCombat} from '../dist/ai/v2/combat-projection.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=(mobile=false)=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],kickoffPlacement:[placements([0,1,2],[[mobile?5:6,7],[3,9],[3,11]]),placements([16,17,18],[[7,7],[14,6],[14,8]])],ballCell:cell(20,7),rerolls:[0,0]});
const macro=(kind,mobile=false)=>({kind,player:0,target:16,path:{player:0,destination:cell(6,7),steps:mobile?[{kind:'step',to:cell(6,7)}]:[],spent:mobile?1:0,success:1,hasBall:false},movementCost:mobile?1:0,movementSuccess:1,destination:null,searchTruncated:false,terminalCost:kind==='blitz'?1:0,resource:kind==='blitz'?'blitz':null});
const limits={replays:30000,drawsPerReplay:12,frontier:30000};
test('one die block preserves all mass and source state',()=>{
 const d=drive(),before=JSON.stringify(d.replayView()),events=JSON.stringify(d.events());
 const r=projectCombat(d,macro('block'),limits);
 assert.equal(r.complete,true);
 assert.ok(Math.abs(r.completedMass-1)<1e-9);
 const turnover=r.outcomes.filter(o=>o.result.execution.reason==='turnover').reduce((s,o)=>s+o.probability,0);
 assert.ok(Math.abs(turnover-1/3)<1e-9);
 assert.ok(r.outcomes.some(o=>o.result.changes.some(c=>c.player===16&&c.from!==c.to)));
 assert.ok(r.outcomes.some(o=>o.result.changes.some(c=>c.after==='injured'||c.after==='ko')));
 assert.equal(JSON.stringify(d.replayView()),before);assert.equal(JSON.stringify(d.events()),events);
});
test('mobile blitz consumes resource on fork only',()=>{
 const d=drive(true),r=projectCombat(d,macro('blitz',true),limits);
 assert.ok(r.outcomes.length>0);
 assert.ok(r.outcomes.every(o=>o.result.view.used.includes('blitz')));
 assert.ok(!d.tacticalView().used.includes('blitz'));
 assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
});
test('budget and invalid target do not invent combat outcomes',()=>{
 const d=drive(),r=projectCombat(d,macro('block'),{replays:1,drawsPerReplay:12,frontier:6});
 assert.equal(r.completedMass,0);assert.ok(Math.abs(r.omittedMass-1)<1e-9);
 assert.throws(()=>projectCombat(d,{...macro('block'),target:17},limits));
});

import {projectMatchAction} from '../dist/ai/v2/match-projection.js';
const match={half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]};
test('underfunded match combat refuses before replay and preserves source',()=>{
 for(const kind of ['block','blitz']){
  const mobile=kind==='blitz',d=drive(mobile),before=JSON.stringify(d.replayView()),events=JSON.stringify(d.events());
  const r=projectMatchAction(d,macro(kind,mobile),{replays:1,drawsPerReplay:12,frontier:6},match,{combatCap:{paths:1,checks:1,candidates:1}});
  assert.equal(r.admission,'combat-budget-refused');
  assert.equal(r.replays,0);assert.equal(r.draws,0);assert.equal(r.outcomes.length,0);
  assert.equal(r.completedMass,0);assert.equal(r.pendingMass,1);assert.equal(r.omittedMass,1);assert.equal(r.complete,false);
  assert.equal(JSON.stringify(d.replayView()),before);assert.equal(JSON.stringify(d.events()),events);
 }
});
test('invalid replay limits cannot bypass validation on combat refusal',()=>{
 assert.throws(()=>projectMatchAction(drive(),macro('block'),{replays:-1,drawsPerReplay:12,frontier:6},match,{combatCap:{paths:1,checks:1,candidates:1}}),RangeError);
});
