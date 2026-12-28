import test from 'node:test';
import assert from 'node:assert/strict';
import {interleaveDefensiveFamilies,defensiveWidth} from '../dist/ai/v2/defensive-decision.js';
test('families alternate and duplicate action identities are removed',()=>{
 const a={},b={},c={};
 assert.deepEqual(interleaveDefensiveFamilies([[a,b],[a,c]]),[a,b,c]);
});
test('urgent search broadens within configured maximum',()=>{
 assert.equal(defensiveWidth(4,8,false),4);
 assert.equal(defensiveWidth(4,8,true),8);
 assert.equal(defensiveWidth(12,8,false),8);
});
