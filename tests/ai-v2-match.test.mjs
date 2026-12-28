import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {validateReplay} from '../dist/replay/replay.js';
const run=versions=>simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],1,0,undefined,8,undefined,versions?{versions}:undefined);
test('V2 opt-in preserves default V1 results',()=>{
 const a=run(),b=run(['V1','V1']);
 assert.deepEqual(a.events,b.events);assert.deepEqual(a.score,b.score);
 assert.deepEqual(a.aiDiagnostics,b.aiDiagnostics);
 assert.equal(a.replay.metadata.aiVersions,undefined);
 assert.deepEqual(b.replay.metadata.aiVersions,['V1','V1']);
});
test('V2 match dispatch and replay metadata',()=>{
 for(const versions of [['V1','V2'],['V2','V1'],['V2','V2']]){
  const m=run(versions);validateReplay(m.replay);
  assert.deepEqual(m.replay.metadata.aiVersions,versions);
  assert.ok(m.v2Diagnostics.length>0);
  assert.ok(m.v2Diagnostics.every(d=>versions[d.side]==='V2'&&d.ended));
  assert.ok(m.aiDiagnostics.every(d=>versions[d.side]==='V1'&&d.ended));
 }
});
test('V2 fixed seed produces identical events and decisions',()=>{
 const a=run(['V2','V2']),b=run(['V2','V2']);
 assert.deepEqual(a.events,b.events);assert.deepEqual(a.v2Diagnostics,b.v2Diagnostics);
});

import {tacticalLineup} from '../scripts/bb-ai-v2-tactical-lineup.mjs';
test('V2 match traces selected offensive and defensive formations',()=>{
 const a=TEAMS[0],lineups=[tacticalLineup(a,'off_left','def_wall'),tacticalLineup(a,'off_right','def_deep')];
 const m=simulateMatch([a,a],['A','A'],1,0,undefined,8,lineups,{versions:['V2','V2']});
 validateReplay(m.replay);
 for(const d of m.v2Diagnostics){
  assert.ok([lineups[d.side].offensive.strategyId,lineups[d.side].defensive.strategyId].includes(d.strategyId));
  assert.ok(d.ended);
 }
 for(const side of [0,1])assert.ok(m.v2Diagnostics.some(d=>d.side===side&&d.strategyId===lineups[side].offensive.strategyId));
});

test('V2 explicit budget preserves default at historical A limit and bounds turns',()=>{
 const simulate=budget=>simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],1,0,undefined,8,undefined,{versions:['V2','V2'],v2Budget:budget});
 const a=run(['V2','V2']),b=simulate(250);
 assert.deepEqual(a.events,b.events);
 assert.deepEqual(a.v2Diagnostics,b.v2Diagnostics);
 const c=simulate(500);validateReplay(c.replay);
 assert.ok(c.v2Diagnostics.length>0);
 assert.ok(c.v2Diagnostics.every(d=>d.ended&&d.used<=500));
 assert.ok(c.v2Diagnostics.some(d=>d.decisions.some(t=>t.budgetBefore===500)));
 for(const invalid of [0,-1,1.5,NaN,Infinity])assert.throws(()=>simulate(invalid),/Budget V2 invalide/);
});
test('V2 budget override does not change V1-only match',()=>{
 const a=run(['V1','V1']);
 const b=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],1,0,undefined,8,undefined,{versions:['V1','V1'],v2Budget:4000});
 assert.deepEqual(a.events,b.events);assert.deepEqual(a.aiDiagnostics,b.aiDiagnostics);
});
