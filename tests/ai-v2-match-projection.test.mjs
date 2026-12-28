import test from 'node:test';
import assert from 'node:assert/strict';
import {TurnClock} from '../dist/match/rules.js';
import {projectMatchAction} from '../dist/ai/v2/match-projection.js';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=()=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],ballCell:cell(7,7),rerolls:[0,0]});
const limits={replays:1,drawsPerReplay:0,frontier:1};
test('clock preserves same-side continuation and increments only new turn',()=>{
 const c=TurnClock.forProjection(1,0,[7,8],[1,0],8);
 c.finish();assert.equal(c.active,0);assert.deepEqual(c.turns,[8,8]);
 c.finish();assert.equal(c.phase,'half-time');
});
test('touchdown counted once, including opposing scorer convention',()=>{
 const c=TurnClock.forProjection(2,0,[8,7],[1,1],8);
 c.finish(1);assert.deepEqual(c.score,[1,2]);assert.deepEqual(c.turns,[8,8]);assert.equal(c.phase,'finished');
});
test('end turn projection uses isolated clock and stops at half or match boundary',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 for(const half of [1,2]){
  const match={half,turnsPerHalf:8,turns:[8,8],score:[1,0]};
  const r=projectMatchAction(d,{kind:'end-turn',reason:'choice'},limits,match);
  assert.equal(r.complete,true);const o=r.outcomes[0].result;
  assert.equal(o.phase,half===1?'half-time':'finished');assert.equal(o.matchTerminal,half===2);
  assert.equal(o.view.closed,true);assert.deepEqual(o.matchContext.score,[1,0]);
  assert.equal(JSON.stringify(d.replayView()),before);
 }
});
