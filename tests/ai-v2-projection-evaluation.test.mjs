import test from 'node:test';
import assert from 'node:assert/strict';
import {TurnClock} from '../dist/match/rules.js';
import {evaluateProjectedActions} from '../dist/ai/v2/projection-evaluation.js';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=()=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],ballCell:cell(7,7),rerolls:[0,0]});
const limits={replays:1,drawsPerReplay:0,frontier:1};
const match={half:2,turnsPerHalf:8,turns:[8,8],score:[1,0]};
const end={kind:'end-turn',reason:'choice'};
const budget={replays:1,perAction:limits,states:1,pathExpansions:0,perStatePaths:0};
test('terminal end turn evaluates acquired score and preserves source',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const r=evaluateProjectedActions(d,[end],match,budget);
 assert.equal(r.comparison.best.expected,1);
 assert.equal(r.usage.replays,1);assert.equal(r.usage.states,1);
 assert.equal(JSON.stringify(d.replayView()),before);
});
test('missing replay or state budget cannot create a best action',()=>{
 for(const b of [{...budget,replays:0},{...budget,states:0}]){
  const r=evaluateProjectedActions(drive(),[end],match,b);
  assert.equal(r.comparison.best,null);assert.equal(r.comparison.complete,false);
 }
});
test('identical successor reuses evaluation within decision',()=>{
 const r=evaluateProjectedActions(drive(),[end,end],match,{...budget,replays:2});
 assert.equal(r.usage.states,1);assert.equal(r.usage.cacheHits,1);
 assert.equal(r.comparison.best,null); // ambiguous end-turn reference
});
