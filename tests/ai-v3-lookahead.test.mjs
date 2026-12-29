import test from 'node:test';
import assert from 'node:assert/strict';
import {groupReferenceBranches,REFERENCE_LOOKAHEAD} from '../dist/ai/v3/lookahead.js';
test('Equivalent outcomes cross the reference threshold together',()=>{
 const branches=[{probability:.03,result:{key:'a'}},{probability:.03,result:{key:'a'}},{probability:.94,result:{key:'b'}}];
 const grouped=groupReferenceBranches(branches,r=>r.key);
 assert.equal(grouped.length,2);
 assert.ok(grouped[0].probability>=REFERENCE_LOOKAHEAD.minProbability);
 assert.ok(Math.abs(grouped.reduce((s,b)=>s+b.probability,0)-1)<1e-12);
 assert.equal(branches[0].probability,.03);
});
test('Unknown equivalence never merges branches',()=>{
 const branches=[{probability:.5,result:1},{probability:.5,result:1}];
 assert.deepEqual(groupReferenceBranches(branches,()=>null),branches);
});
