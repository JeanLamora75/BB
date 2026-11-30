import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {SearchBudget,AI_CONFIG} from '../dist/ai/paths.js';
import {diagnoseTurn} from '../dist/ai/search.js';
import {simulateMatch} from '../dist/ai/match.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
const fixture=()=>new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7)});
test('R1: zero primary budget does not prevent useful actions',()=>{for(const level of ['A','B','C']){const d=fixture(),r=diagnoseTurn(d,level,new SearchBudget(0));assert.equal(r.ended,true);assert.ok(r.actions>0);assert.equal(r.budgetStops,0);assert.equal(r.expanded,0);assert.ok(r.fallbackExpanded>0&&r.fallbackExpanded<=8192);d.assertConsistent();}});
test('R1-06: seed21 regression, bounded deterministic execution',()=>{const run=()=>simulateMatch([TEAMS[0],TEAMS[1]],['A','B'],21,0);const a=run();assert.deepEqual(a.turns,[8,8]);assert.ok(a.aiDiagnostics.length>0);for(const t of a.aiDiagnostics){assert.equal(t.ended,true);assert.equal(t.budgetStops,0);assert.ok(t.expanded<=AI_CONFIG[t.level].budget);assert.ok(t.fallbackExpanded>=0&&t.fallbackExpanded<=8192);}assert.deepEqual(a,run());
 for(const t of a.aiDiagnostics){if(t.reason==='end-turn'){const last=t.decisions.at(-1);assert.equal(last?.selected,'end');assert.equal(last?.fallback?.selected,'end');}assert.equal(t.fallbackExpanded,t.decisions.reduce((n,d)=>n+(d.fallback?.expanded??0),0));}
 const {teams}=a.statistics;
 console.log('BB-R1-SEED21 '+JSON.stringify({score:a.score,turns:a.turns,actions:teams.map(t=>t.actions),blocks:teams.map(t=>t.blocks),passes:teams.map(t=>t.passesAttempted),pickups:teams.map(t=>t.pickups),primaryExpanded:a.expanded,fallbackExpanded:a.aiDiagnostics.reduce((n,t)=>n+t.fallbackExpanded,0),fallbackActions:a.aiDiagnostics.flatMap(t=>t.decisions).filter(d=>d.fallback&&d.selected!=='end').length,reasonCounts:Object.fromEntries([...new Set(a.aiDiagnostics.map(t=>t.reason))].map(k=>[k,a.aiDiagnostics.filter(t=>t.reason===k).length])),budgetOnlyEnds:a.aiDiagnostics.filter(t=>t.reason==='end-turn'&&t.decisions.at(-1)?.fallback?.selected!=='end').length,activated:[0,1].map(side=>[...new Set(a.events.filter(e=>e.type==='action-start'&&Math.floor(e.data.player/16)===side).map(e=>e.data.player))]),secondHalfPickups:(()=>{let half=1,side=null,turns=[0,0],out=[];for(const e of a.events){if(e.type==='half-start'){half=e.data.half;turns=[0,0];}if(e.type==='turn-start'){side=e.data.side;turns[side]++;}if(half===2&&e.type==='pickup')out.push({player:e.data.player,side,turn:turns[side]});}return out;})()}));
});

import {fallback} from '../dist/ai/fallback.js';
const view=()=>fixture().tacticalView();
test('R1-01/04: all eligible players examined and last carrier can score',()=>{
 const v=view(),id=10;
 const players=v.players.map(p=>p.id===id?{...p,cell:cell(24,7),status:'standing'}:p.side===1?{...p,cell:null,status:'reserve'}:p);
 const report=fallback({...v,players,ball:{kind:'held',player:id},attackX:25});
 assert.equal(report.decision.kind,'move');assert.equal(report.decision.path.player,id);assert.equal(report.decision.path.destination%26,25);assert.equal(report.decision.path.success,1);
 assert.deepEqual(report.examined,Array.from({length:11},(_,i)=>i));
});
test('R1-02: isolated prone player can stand',()=>{
 const v=view(),players=v.players.map(p=>p.id===0?{...p,status:'prone'}:{...p,activated:true,cell:null,status:'reserve'});
 const r=fallback({...v,players,ball:{kind:'held',player:0},attackX:25});
 assert.equal(r.decision.kind,'move');assert.equal(r.decision.path.steps[0].kind,'stand');
});
test('R1-03/05: no eligible player or blocked state yields no search',()=>{
 const v=view();for(const state of [{...v,players:v.players.map(p=>({...p,activated:true}))},{...v,blocked:true},{...v,turnover:true}]){
 const r=fallback(state);assert.equal(r.decision.kind,'end');assert.equal(r.expanded,0);assert.deepEqual(r.examined,[]);
 }
});
test('R1-07: no useful examined move permits ending',()=>{
 const v=view(),players=v.players.map(p=>p.id===0?{...p,activated:false}: {...p,activated:true});
 const r=fallback({...v,players,ball:{kind:'held',player:3}});
 assert.equal(r.decision.kind,'end');assert.deepEqual(r.examined,[0]);
});
test('R1-08: fallback search is deterministic and does not change drive or journal',()=>{
 const d=fixture(),v=d.tacticalView(),events=d.events();assert.deepEqual(fallback(v),fallback(v));assert.deepEqual(d.tacticalView(),v);assert.deepEqual(d.events(),events);
});

test('R1-01: actual no-roll touchdown on A B C at zero primary budget',()=>{
 for(const level of ['A','B','C']){
  const moved=setup.map(side=>side.map(p=>({...p})));moved[0][10].cell=cell(24,13);
  const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(7,7),kickoffLanding:{receiver:0,cell:null},onBonusEnd:()=>0,onTurnEnd:()=>null});
  d.awardTouchback(10);const before=d.events().length;
  const r=diagnoseTurn(d,level,new SearchBudget(0));
  assert.equal(r.ended,true);assert.equal(d.scorer,0);assert.equal(r.actions,1);assert.equal(d.events().slice(before).filter(e=>e.type==='touchdown').length,1);assert.equal(d.events().slice(before).filter(e=>e.type==='dice-roll').length,0);d.assertConsistent();
  assert.deepEqual(d.checkpoint().rngState,Rng.fromSeed(1,0).state());
 }
});
test('R1-02: actual prone recovery, no repeated activation',()=>{
 const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7),kickoff:{kind:'invasion',targets:[8],rolls:[{id:8,roll:6}]}});
 d.endTurn();d.endTurn();assert.equal(d.player(8).status,'prone');
 const before=d.events().length,r=diagnoseTurn(d,'A',new SearchBudget(0));
 assert.equal(r.ended,true);const events=d.events().slice(before);assert.equal(events.filter(e=>e.type==='stand'&&e.data.player===8).length,1);assert.equal(events.filter(e=>e.type==='action-start'&&e.data.player===8).length,1);d.assertConsistent();
});
test('R1-05: open activation prevents new actions in executor',()=>{
 const d=fixture();d.begin(8,'move');const before=d.events();const r=diagnoseTurn(d,'C',new SearchBudget(0));assert.equal(r.ended,false);assert.equal(r.reason,'blocked');assert.deepEqual(d.events(),before);assert.equal(r.fallbackExpanded,0);
});
test('R1-08: search leaves actual RNG checkpoint unchanged',()=>{
 const make=()=>new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7),onTurnEnd:()=>null});
 const a=make(),b=make();fallback(a.tacticalView());a.endTurn();b.endTurn();assert.deepEqual(a.checkpoint().rngState,b.checkpoint().rngState);
});
