import test from 'node:test';
import assert from 'node:assert/strict';
import {ProjectionFrontier} from '../dist/ai/v2/projection-search.js';
import {mergeTerminalOutcomes} from '../dist/ai/v2/anticipation-tree.js';
test('frontier retains stable probability ordering',()=>{const q=new ProjectionFrontier();for(const [id,mass] of [['a',.1],['b',.5],['c',.5],['d',.2]])q.push({id,mass});assert.ok(Math.abs(q.mass()-1.3)<1e-9);assert.deepEqual(Array.from({length:4},()=>q.pop().id),['b','c','d','a']);assert.equal(q.pop(),undefined);});
const result={settled:true,continuation:null,view:{side:0},matchContext:{score:[0,0]},phase:'turn',active:0,matchTerminal:false,scoreIncludesDriveTouchdown:true,rerolls:[1,1],bribes:[0,0],execution:{reason:'completed'},events:[]};
test('exact terminal merge preserves probability',()=>{const r=mergeTerminalOutcomes([{probability:.2,result},{probability:.3,result:structuredClone(result)}]);assert.equal(r.length,1);assert.equal(r[0].probability,.5);});
test('different resources and continuations remain distinct',()=>{const r=mergeTerminalOutcomes([{probability:.2,result},{probability:.3,result:{...result,rerolls:[0,1]}},{probability:.5,result:{...result,continuation:{}}}]);assert.equal(r.length,3);});
