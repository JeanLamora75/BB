import test from 'node:test';
import assert from 'node:assert/strict';
import {previewEffect} from '../../src/data-studio/services/effects.mjs';
const effect=(type,value,target='character',duration_matches=null)=>({code:'test',type,value,target,duration_matches});
test('health bounds and restoration',()=>{assert.equal(previewEffect(effect('health_delta',-40),{health:20}).after,0);assert.equal(previewEffect(effect('health_delta',75),{health:60}).after,100);assert.equal(previewEffect(effect('health_restore',100),{health:60}).after,100);});
test('strength duration and reputation',()=>{const p=previewEffect(effect('strength_delta',-2,'character',3),{strength:4});assert.equal(p.after,2);assert.equal(p.duration_matches,3);assert.equal(p.temporary,true);assert.equal(previewEffect(effect('reputation_delta',2),{reputation:10}).after,12);});
test('treasury and invalid states',()=>{assert.equal(previewEffect(effect('treasury_delta',1500,'team'),{treasury:1000}).after,2500);assert.throws(()=>previewEffect(effect('treasury_delta',-1500,'team'),{treasury:1000}));assert.throws(()=>previewEffect(effect('health_delta',1),{health:101}));assert.throws(()=>previewEffect(effect('health_delta',1,'team'),{health:20}));});
test('simulation does not mutate input',()=>{const e=Object.freeze(effect('strength_delta',-2)),s=Object.freeze({strength:4});assert.equal(previewEffect(e,s).after,2);assert.equal(s.strength,4);});
