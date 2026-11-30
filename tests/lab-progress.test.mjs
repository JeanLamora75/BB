import test from 'node:test';
import assert from 'node:assert/strict';
import {labManifest} from '../dist/lab/config.js';
import {simulateMatch} from '../dist/ai/match.js';
import {matchFingerprints} from '../dist/export/hash.js';
test('L07-C progress observations preserve all deterministic fingerprints',async()=>{
 const m=labManifest({teams:['H','O'],levels:['A','B'],seed:17,receiver:0});
 const observations=[];
 const a=simulateMatch(m.teams,m.config.levels,m.config.seed,m.config.receiver);
 const b=simulateMatch(m.teams,m.config.levels,m.config.seed,m.config.receiver,p=>observations.push(p));
 assert.deepEqual(await matchFingerprints(a),await matchFingerprints(b));
 assert.ok(observations.length>1);
 assert.equal(observations[0].step,1);
 assert.equal(observations.at(-1).phase,'finished');
 for(const [i,p] of observations.entries()){
  assert.equal(p.step,i+1);assert.ok(p.half===1||p.half===2);
  assert.equal(p.turns.length,2);assert.ok(p.turns.every(n=>Number.isInteger(n)&&n>=0&&n<=8));
 }
});
