import test from 'node:test';
import assert from 'node:assert/strict';
import {strategicPolicy} from '../dist/ai/v2/strategy.js';
test('V2 accelerates when trailing late',()=>{
 const p=strategicPolicy({turnsRemaining:2,scoreMargin:-1});
 assert.equal(p.accelerate,true);assert.equal(p.allowPreparation,false);assert.equal(p.attackMinimum,1/3);
});
test('V2 protects a lead without disabling scoring',()=>{
 const p=strategicPolicy({turnsRemaining:4,scoreMargin:1});
 assert.equal(p.advanceMinimum,2/3);assert.equal(p.scoreMinimum,0.5);
});
test('V2 final turn prioritizes scoring',()=>{
 const p=strategicPolicy({turnsRemaining:1,scoreMargin:1});
 assert.equal(p.scoreMinimum,0.25);assert.equal(p.allowPreparation,false);
});
