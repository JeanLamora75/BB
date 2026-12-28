import test from 'node:test';
import assert from 'node:assert/strict';
import {recoveryPhase,defensiveRecovery} from '../dist/ai/v2/defensive-recovery.js';
const view={side:0,blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,turnover:false,players:[{id:1,side:0,cell:10},{id:2,side:1,cell:11}]};
test('settled possession determines transition',()=>{
 assert.equal(recoveryPhase({...view,ball:{kind:'held',player:1}}),'offense');
 assert.equal(recoveryPhase({...view,ball:{kind:'held',player:2}}),'defend');
 assert.equal(recoveryPhase({...view,ball:{kind:'loose',cell:10}}),'recover');
});
test('unresolved or turnover cannot trigger counterattack',()=>{
 assert.equal(recoveryPhase({...view,turnover:true,ball:{kind:'held',player:1}}),'unresolved');
 assert.equal(recoveryPhase({...view,ball:{kind:'airborne',cell:10}}),'unresolved');
});
test('invalid budget rejected',()=>assert.throws(()=>defensiveRecovery(view,[],[],{checks:-1,intents:64})));
