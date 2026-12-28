import test from 'node:test';
import assert from 'node:assert/strict';
import {fallbackPressureRelief} from '../dist/ai/v2/experimental-fallback.js';
test('safe lateral escape and bounded retreat have positive value',()=>{
 assert.ok(fallbackPressureRelief(1,0,2,0,2)>0);
 assert.ok(fallbackPressureRelief(.9,-2,2,1,1)>0);
});
test('unsafe escape, excessive retreat and unchanged pressure have no relief value',()=>{
 assert.equal(fallbackPressureRelief(.89,0,2,0,2),0);
 assert.equal(fallbackPressureRelief(1,-3,2,0,2),0);
 assert.equal(fallbackPressureRelief(1,0,2,2,2),0);
});
