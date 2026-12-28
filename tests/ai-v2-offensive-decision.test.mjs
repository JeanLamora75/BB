import test from 'node:test';
import assert from 'node:assert/strict';
import {interleaveOffensiveFamilies} from '../dist/ai/v2/offensive-decision.js';
test('families interleave without repeating action objects',()=>{
 const a={kind:'move',player:1},b={kind:'move',player:2},c={kind:'pass',player:3},d={kind:'blitz',player:4};
 assert.deepEqual(interleaveOffensiveFamilies([[a,b],[c,a],[d]]),[a,c,d,b]);
});
test('empty families remain empty',()=>{
 assert.deepEqual(interleaveOffensiveFamilies([[],[]]),[]);
});
