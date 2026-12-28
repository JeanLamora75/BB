import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {projectTransferFoul} from '../dist/ai/v2/transfer-foul-projection.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
function fixture(adjacent){
 for(let seed=1;seed<=64;seed++){
  const d=new Drive({teams:[team(0),team(1)],first:0,seed,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],kickoffPlacement:[placements([0,1,2],[[5,7],[adjacent?7:12,7],[3,11]]),placements([16,17,18],[[14,6],[14,7],[14,8]])],ballCell:cell(6,7),rerolls:[0,0]});
  d.begin(0,'move');d.step(cell(6,7));
  if(d.tacticalView().blocked||d.turnover)continue;
  d.finishAction();
  if(d.tacticalView().ball.kind==='held'){d.endTurn();d.endTurn();return d;}
 }
 throw new Error('No settled carrier fixture');
}
const macro=(kind,target=1)=>({kind,player:0,target,path:{player:0,destination:cell(6,7),steps:[],spent:0,success:1,hasBall:true},movementCost:0,movementSuccess:1,destination:null,searchTruncated:false,terminalCost:0,resource:kind});
const limits={replays:30000,drawsPerReplay:12,frontier:30000};
test('handoff explores reception and preserves source',()=>{
 const d=fixture(true),before=JSON.stringify(d.replayView());
 const r=projectTransferFoul(d,macro('handoff'),limits);
 assert.ok(r.outcomes.some(o=>o.result.receiverHasBall));
 assert.ok(r.outcomes.some(o=>!o.result.receiverHasBall));
 assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
 assert.equal(JSON.stringify(d.replayView()),before);
});
test('pass explores transfer and reports possession',()=>{
 const d=fixture(false),r=projectTransferFoul(d,macro('pass'),limits);
 assert.ok(r.outcomes.some(o=>o.result.receiverHasBall&&o.result.possessionSide===0));
 assert.ok(r.outcomes.every(o=>o.result.view.used.includes('pass')));
 assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
});
test('invalid foul target and exhausted replay budget',()=>{
 const d=fixture(true);
 assert.throws(()=>projectTransferFoul(d,macro('foul'),limits));
 const r=projectTransferFoul(d,macro('handoff'),{replays:0,drawsPerReplay:12,frontier:6});
 assert.equal(r.completedMass,0);assert.equal(r.omittedMass,1);
});
