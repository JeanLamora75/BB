import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng,neighbors} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {SearchBudget,AI_CONFIG} from '../dist/ai/paths.js';
import {playTurn} from '../dist/ai/policy-a.js';
import {simulateMatch} from '../dist/ai/match.js';
import {assistGain,blockPlayers} from '../dist/ai/block-evaluation.js';
import {blockPlan} from '../dist/match/block.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
test('R3-QA-03/04: a positive unrelated choice cannot mask safe recovery',()=>{
 let seed=0;while(Rng.fromSeed(seed,0).die(6)<3)seed++;
 const moved=setup.map(s=>s.map(p=>({...p})));moved[0][10].cell=cell(4,13);
 const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(0,13),onTurnEnd:()=>null});
 let first=true;
 const r=playTurn(d,new SearchBudget(250),250,()=>{if(!first)return {kind:'end',value:0};first=false;return {kind:'move',path:{player:3,destination:cell(9,0),steps:[{kind:'step',to:cell(9,0)}],spent:1,success:1,hasBall:false},value:30};});
 assert.equal(r.ended,true);assert.equal(d.events().find(e=>e.type==='action-start').data.player,10);assert.ok(d.events().some(e=>e.type==='pickup'));d.assertConsistent();
});
test('R3-QA-05: execute a legal support then a two-dice block',()=>{
 const moved=setup.map(s=>s.map(p=>({...p})));moved[0][0].cell=cell(10,12);moved[0][1].cell=cell(13,13);moved[1][0].cell=cell(11,12);
 const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(7,7)});
 const before=blockPlan(blockPlayers(d.tacticalView()),0,16);assert.equal(before.dice,1);
 d.begin(1,'move');d.step(cell(12,12));d.finishAction();
 const after=blockPlan(blockPlayers(d.tacticalView()),0,16);assert.equal(after.dice,2);assert.ok(after.offensive.includes(1));
 d.begin(0,'block');d.startBlock(16);assert.equal(d.blockPending.faces.length,2);
});
function metrics(a,seed){
 let half=1,side=0,turns=[0,0],out=[];
 for(const e of a.events){if(e.type==='half-start'){half=e.data.half;turns=[0,0];}if(e.type==='turn-start'){side=e.data.side;turns[side]++;}if(e.type==='pickup'||((e.type==='dice-roll'||e.type==='dice-reroll')&&e.data.check==='pickup'))out.push({half,side,turn:turns[side],seq:e.seq,type:e.type,...e.data});}
 return {seed,score:a.score,turns:a.turns,actions:a.statistics.teams.map(t=>t.actions),pickups:out,turnovers:a.aiDiagnostics.filter(t=>t.reason==='turnover').length,budgetOnlyEnds:a.aiDiagnostics.filter(t=>t.reason==='end-turn'&&t.decisions.at(-1)?.fallback?.selected!=='end').length,looseDecisions:a.aiDiagnostics.flatMap(t=>t.decisions.filter(d=>d.ballBefore?.kind==='loose').map(d=>({half:t.half,turns:t.turnCounters,side:t.side,selected:d.selected,player:d.player,origin:d.origin,destination:d.destination,ball:d.ballBefore.cell})))};
}
test('R3-QA-01/02/06/07: multi-seed observed recovery diagnostic',()=>{
 for(const seed of [7,21,42]){
 const a=simulateMatch([TEAMS[0],TEAMS[1]],['A','B'],seed,0),m=metrics(a,seed);
 assert.deepEqual(a.turns,[8,8]);assert.equal(m.budgetOnlyEnds,0);assert.ok(a.aiDiagnostics.every(t=>t.ended&&t.expanded<=AI_CONFIG[t.level].budget&&t.fallbackExpanded<=8192));
 console.log('BB-R3-QA '+JSON.stringify(m));
 }
});
