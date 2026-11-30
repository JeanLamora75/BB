import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {assistGain,expectedBlock,blockPlayers} from '../dist/ai/block-evaluation.js';
import {blockPlan} from '../dist/match/block.js';
import {evaluatePath} from '../dist/ai/evaluation.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(extra=false){
 const v=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7)}).tacticalView();
 const positions=[[0,10,7],[1,12,10],[16,11,7],...(extra?[[17,13,9]]:[])];
 return {...v,ball:{kind:'held',player:16},players:v.players.map(p=>{const e=positions.find(q=>q[0]===p.id);return e?{...p,cell:cell(e[1],e[2]),status:'standing',activated:false,player:{...p.player,profile:{...p.player.profile,st:3,skills:[]}}}:{...p,cell:null,status:'reserve'};})};
}
test('R3-04: legal assist improves block odds; marked or activated blocker does not qualify',()=>{
 const v=fixture(),to=cell(12,8),p={player:1,destination:to,steps:[{kind:'step',to}],spent:2,success:1,hasBall:false};
 assert.equal(blockPlan(blockPlayers(v),0,16).dice,1);
 const next={...v,players:v.players.map(q=>q.id===1?{...q,cell:to}:q)};
 assert.equal(blockPlan(blockPlayers(next),0,16).dice,2);
 assert.ok(expectedBlock(next,0,16)>expectedBlock(v,0,16));
 assert.ok(assistGain(v,1,to)>0);assert.ok(evaluatePath(v,p).assist>0);
 assert.equal(assistGain(fixture(true),1,to),0);
 assert.equal(assistGain({...v,players:v.players.map(q=>q.id===0?{...q,activated:true}:q)},1,to),0);
});
test('R3-05: carrier knockdown is more valuable than otherwise identical block',()=>{
 const v=fixture();assert.ok(expectedBlock(v,0,16)>expectedBlock({...v,ball:{kind:'loose',cell:cell(9,9)}},0,16));
});
test('R3-06: unchanged useful support cannot obtain extra assist reward',()=>{
 const v=fixture(),to=cell(12,8),next={...v,players:v.players.map(q=>q.id===1?{...q,cell:to}:q)};assert.equal(assistGain(next,1,to),0);
});
