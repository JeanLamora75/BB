import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {playReferenceDecision} from '../dist/ai/v3/controller.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=()=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],ballCell:cell(7,7),rerolls:[0,0]});
const match={half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]};
test('V3 controller refuses open activation without mutating drive',()=>{
 const d=drive();d.begin(0,'move');const before=JSON.stringify(d.replayView());
 const r=playReferenceDecision(d,match);
 assert.equal(r.status,'unsupported-phase');assert.equal(r.phase,'activation-open');
 assert.equal(JSON.stringify(d.replayView()),before);
});
test('V3 controller executes voluntary end when all actors have activated',()=>{
 const d=drive();
 for(const id of [0,1,2]){d.begin(id,'move');d.finishAction();}
 const r=playReferenceDecision(d,match);
 assert.equal(r.status,'executed');assert.equal(r.action.kind,'end-turn');
 assert.equal(d.side,1);d.assertConsistent();
});
