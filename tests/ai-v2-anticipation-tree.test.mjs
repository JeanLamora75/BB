import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {buildAnticipationTree} from '../dist/ai/v2/anticipation-tree.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=()=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],ballCell:cell(7,7),rerolls:[0,0]});
const limits={replays:1,drawsPerReplay:0,frontier:1};
const match={half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]};
const end={kind:'end-turn',reason:'choice'};
const budget={depth:2,nodes:8,replays:8,perAction:limits};
test('end turn is terminal and mass is conserved',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const r=buildAnticipationTree(d,match,[end],()=>{throw new Error('terminal expanded');},budget);
 assert.equal(r.root.kind,'decision');
 const a=r.root.alternatives[0];
 assert.equal(a.branches[0].node.reason,'terminal');
 assert.ok(Math.abs(a.branches.reduce((s,b)=>s+b.node.mass,0)+a.omittedMass-a.mass)<1e-9);
 assert.equal(JSON.stringify(d.replayView()),before);
});
test('zero budget preserves root mass without projecting',()=>{
 const r=buildAnticipationTree(drive(),match,[end],()=>[],{...budget,replays:0});
 assert.equal(r.root.reason,'budget');assert.equal(r.root.mass,1);assert.equal(r.usage.replays,0);
});
test('alternatives are not additive probabilities',()=>{
 const r=buildAnticipationTree(drive(),match,[end,end],()=>[],budget);
 assert.equal(r.root.alternatives.length,1);
 assert.equal(r.root.omittedActions,1);
 for(const a of r.root.alternatives)assert.equal(a.mass,1);
});
test('depth and node limits stop expansion',()=>{
 const r=buildAnticipationTree(drive(),match,[end],()=>[],{...budget,nodes:1});
 assert.equal(r.root.omittedActions,1);assert.equal(r.usage.expandedNodes,1);
 assert.throws(()=>buildAnticipationTree(drive(),match,[end],()=>[],{...budget,depth:4}));
});
