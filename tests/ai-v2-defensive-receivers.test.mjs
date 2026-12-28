import test from 'node:test';
import assert from 'node:assert/strict';
import {defensiveReceivers} from '../dist/ai/v2/defensive-receivers.js';
test('invalid receiver budget rejected before board inspection',()=>{
 assert.throws(()=>defensiveReceivers({},[],-1),RangeError);
});
