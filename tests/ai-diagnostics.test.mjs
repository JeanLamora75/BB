import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {SearchBudget,AI_CONFIG} from '../dist/ai/paths.js';
import {diagnoseTurn,playTurnLevel} from '../dist/ai/search.js';
import {simulateMatch,MatchDiagnosticError} from '../dist/ai/match.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
const fixture=(seed=1)=>new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:cell(7,7),onTurnEnd:()=>null});
test('L06-C instrumented execution preserves journal and RNG for A B C',()=>{
 for(const level of ['A','B','C']){
  const a=fixture(),b=fixture(),r=diagnoseTurn(a,level),plain=playTurnLevel(b,level);
  assert.equal(r.ended,plain.ended);assert.equal(r.actions,plain.actions);assert.equal(r.expanded,plain.expanded);
  assert.equal(r.reason,plain.reason);assert.deepEqual(a.events(),b.events());assert.equal(a.closed,true);assert.equal(b.closed,true);assert.deepEqual(a.checkpoint(),b.checkpoint());
  assert.equal(r.expanded,r.decisions.reduce((n,d)=>n+d.expanded,0));
  assert.ok(r.depthReached<=AI_CONFIG[level].depth);assert.ok(r.expanded<=r.budgetLimit);
  assert.deepEqual(r,diagnoseTurn(fixture(),level));
 }
});
test('L06-C zero primary budget reports deterministic fallback for all levels',()=>{
 for(const level of ['A','B','C']){
  const r=diagnoseTurn(fixture(),level,new SearchBudget(0));
  assert.equal(r.ended,true);assert.ok(r.actions>0);assert.equal(r.expanded,0);assert.ok(r.fallbackExpanded>0);
  assert.equal(r.budgetExhausted,true);assert.equal(r.budgetStops,0);
  assert.notEqual(r.decisions[0].selected,'end');assert.ok(r.decisions[0].fallback);
 }
});
test('L06-C reports exceptions without fabricating success or executed actions',()=>{
 const d=fixture(),before=d.events(),r=diagnoseTurn(d,'A',new SearchBudget(251));
 assert.equal(r.ended,false);assert.equal(r.reason,'exception');assert.match(r.error,/Budget/);
 assert.equal(r.actions,null);assert.deepEqual(d.events(),before);
});
test('L06-C match reports actual side, configured level and budget totals',()=>{
 const m=simulateMatch([TEAMS[0],TEAMS[1]],['A','A'],17,1);
 assert.ok(m.aiDiagnostics.length>0);
 assert.equal(m.expanded,m.aiDiagnostics.reduce((n,t)=>n+t.expanded,0));
 for(const t of m.aiDiagnostics){assert.equal(t.level,'A');assert.ok(t.half===1||t.half===2);assert.equal(t.ended,true);assert.equal(t.error,null);}
 assert.deepEqual(m,simulateMatch([TEAMS[0],TEAMS[1]],['A','A'],17,1));
});

test('L06-C preserves match context for failures outside the turn executor',()=>{
 const invalid={...TEAMS[0],players:[]};
 // Invalid level is a failure before the turn diagnostic can be initialized.
 assert.throws(()=>simulateMatch([TEAMS[0],TEAMS[1]],['invalid','invalid'],17,1),
  e=>e instanceof MatchDiagnosticError&&e.step>0&&typeof e.phase==='string'&&Array.isArray(e.diagnostics));
 // Empty roster support is a clock convention, not a forced exception.
 const m=simulateMatch([TEAMS[0],invalid],['A','A'],17,1);
 assert.equal(m.aiDiagnostics.length,0);
});
