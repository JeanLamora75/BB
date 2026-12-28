import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,SKILLS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {projectMovement} from '../dist/ai/v2/movement-projection.js';
const team=(side,skills=[])=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:i===0?skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=(skills=[],rerolls=[0,0])=>new Drive({teams:[team(0,skills),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],kickoffPlacement:[placements([0,1,2],[[5,7],[5,9],[10,7]]),placements([16,17,18],[[14,6],[14,7],[14,8]])],ballCell:cell(7,7),rerolls});
const move=(xs,hasBall)=>{const path={player:0,destination:cell(xs.at(-1),7),steps:xs.map(x=>({kind:'step',to:cell(x,7)})),spent:xs.length,success:1,hasBall};return {kind:'move',player:0,path,movementCost:path.spent,movementSuccess:1,destination:null,searchTruncated:false,terminalCost:0,resource:null,outcomes:[]}};
const limits={replays:10000,drawsPerReplay:12,frontier:10000};
test('deterministic movement and source isolation',()=>{
 const d=drive(),before=JSON.stringify(d.replayView()),events=JSON.stringify(d.events());
 const r=projectMovement(d,move([6],false),limits);
 assert.equal(r.complete,true);assert.equal(r.outcomes.length,1);
 assert.equal(r.outcomes[0].result.execution.reason,'completed');
 assert.equal(r.outcomes[0].result.view.players[0].cell,cell(6,7));
 assert.equal(JSON.stringify(d.replayView()),before);assert.equal(JSON.stringify(d.events()),events);
});
test('pickup branches retain success and turnover mass',()=>{
 const d=drive(),r=projectMovement(d,move([6,7],true),limits);
 const mass=r.outcomes.filter(o=>o.result.execution.reason==='completed').reduce((s,o)=>s+o.probability,0);
 assert.ok(Math.abs(mass-2/3)<1e-9);
 assert.ok(r.outcomes.some(o=>o.result.execution.reason==='turnover'));
 assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
});
test('sure hands retry improves pickup probability without consuming team stock',()=>{
 const d=drive([SKILLS.SureHands],[1,0]),r=projectMovement(d,move([6,7],true),limits);
 const mass=r.outcomes.filter(o=>o.result.execution.reason==='completed').reduce((s,o)=>s+o.probability,0);
 assert.ok(Math.abs(mass-8/9)<1e-9);
 assert.ok(r.outcomes.every(o=>o.result.rerolls[0]===1));
});
test('limited exploration does not invent a successful outcome',()=>{
 const r=projectMovement(drive(),move([6,7],true),{replays:1,drawsPerReplay:12,frontier:6});
 assert.equal(r.completedMass,0);assert.ok(Math.abs(r.omittedMass-1)<1e-9);
});
