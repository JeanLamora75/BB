import test from 'node:test';
import assert from 'node:assert/strict';
import {defensiveDeadline} from '../dist/ai/v2/defensive-context.js';
test('immediate and future threats respect remaining turns',()=>{
 assert.deepEqual(defensiveDeadline(8,8,1),{horizon:1,urgency:'immediate'});
 assert.deepEqual(defensiveDeadline(9,8,1),{horizon:2,urgency:'beyond-horizon'});
 assert.deepEqual(defensiveDeadline(9,8,2),{horizon:2,urgency:'within-half'});
});
test('unknown clock is not assumed to be eight turns',()=>{
 assert.equal(defensiveDeadline(8,8,null).urgency,'unknown');
 assert.equal(defensiveDeadline(8,8,0).urgency,'expired');
});
