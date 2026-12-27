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
