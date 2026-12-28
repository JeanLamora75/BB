import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {executeMacro} from '../dist/ai/v2/macro-executor.js';
import {projectMatchAction} from '../dist/ai/v2/match-projection.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,x)=>ids.map((id,i)=>({id,cell:cell(x,6+i)}));
const drive=()=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],12),placements([16,17,18],13)],ballCell:cell(10,7),rerolls:[0,0]});
const path={player:0,destination:cell(12,6),steps:[],spent:0,success:1,hasBall:false};
const action={kind:'block',player:0,path,movementCost:0,movementSuccess:1,destination:null,searchTruncated:false,terminalCost:0,resource:null,target:16};
test('empty policy preserves historical block execution',()=>{
 const a=drive(),b=drive();
 assert.deepEqual(executeMacro(a,action),executeMacro(b,action,undefined,{}));
 assert.deepEqual(a.replayView(),b.replayView());
});
test('explicit legal block policy is invoked',()=>{
 const d=drive();let calls=0;
 executeMacro(d,action,undefined,{block:c=>{calls++;assert.ok(c.choices.length);return c.choices[0];}});
 assert.equal(calls,1);d.assertConsistent();
});
test('projection uses policy without mutating source',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const match={half:1,turns:[1,0],turnsPerHalf:8,score:[0,0]};
 let calls=0;
 projectMatchAction(d,action,{replays:64,drawsPerReplay:16,frontier:256},match,{block:c=>{calls++;return c.choices[0]??null;}});
 assert.ok(calls>0);assert.equal(JSON.stringify(d.replayView()),before);
});
