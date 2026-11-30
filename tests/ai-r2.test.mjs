import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng,neighbors} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {findPaths,SearchBudget} from '../dist/ai/paths.js';
import {fallback} from '../dist/ai/fallback.js';
import {diagnoseTurn} from '../dist/ai/search.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
const seed=Array.from({length:100},(_,i)=>i).find(i=>Rng.fromSeed(i,0).die(6)>=3);
function fixture(side=0,obstacle=false){
 const moved=setup.map(s=>s.map(p=>({...p})));
 moved[side][10].cell=cell(side===0?4:21,13);
 if(obstacle)moved[side][9].cell=cell(side===0?3:22,13);
 return new Drive({teams:[TEAMS[0],TEAMS[0]],first:side,seed,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(side===0?0:25,13),onTurnEnd:()=>null});
}
test('R2-01: actual recovery four squares away on all levels with zero primary budget',()=>{for(const level of ['A','B','C']){
 const d=fixture(),r=diagnoseTurn(d,level,new SearchBudget(0));assert.equal(r.ended,true);assert.ok(d.events().some(e=>e.type==='pickup'&&e.data.player===10));d.assertConsistent();
}});
test('R2-02: mirrored path avoids occupied squares within 16 expansions',()=>{for(const side of [0,1]){
 const v=fixture(side,true).tacticalView(),id=side*16+10,b=new SearchBudget(16),r=findPaths(v,id,b,true);
 const p=r.paths.find(p=>p.hasBall);assert.ok(p);let at=v.players.find(p=>p.id===id).cell;
 for(const s of p.steps){if(s.kind==='stand')continue;assert.ok(neighbors(at).includes(s.to));assert.ok(!v.players.some(q=>q.id!==id&&q.cell===s.to));at=s.to;}assert.ok(r.expanded<=16);
}});
test('R2-03: Sure Hands increases pickup probability without consuming dice',()=>{
 const d=fixture(),v=d.tacticalView(),u=v.players.find(p=>p.id===10),thrower=TEAMS[0].players[6].profile;
 const next={...v,players:v.players.map(p=>p.id===10?{...p,player:{...u.player,profile:thrower}}:p)};
 const a=findPaths(v,10,new SearchBudget(16),true).paths.find(p=>p.hasBall),b=findPaths(next,10,new SearchBudget(16),true).paths.find(p=>p.hasBall);
 assert.ok(a&&b);assert.ok(b.success>a.success);assert.deepEqual(d.tacticalView(),v);
});
test('R2-04: carrier progresses over several squares with bounded secours',()=>{
 const v=fixture().tacticalView(),r=fallback({...v,ball:{kind:'held',player:10}});assert.equal(r.decision.kind,'move');assert.equal(r.decision.path.player,10);assert.ok(r.decision.path.destination%26>=8);
});
