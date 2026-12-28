import test from 'node:test';
import assert from 'node:assert/strict';
import {defensiveBand,defensiveScreens} from '../dist/ai/v2/defensive-screens.js';
test('wing and center boundaries',()=>{
 assert.deepEqual([0,3,4,10,11,14].map(defensiveBand),['upper-wing','upper-wing','center','center','lower-wing','lower-wing']);
});
test('blocked phase does not generate screens',()=>{
 assert.equal(defensiveScreens({blocked:true},[]).intents.length,0);
});
test('negative budget rejected',()=>{
 assert.throws(()=>defensiveScreens({blocked:true},[],-1));
});
