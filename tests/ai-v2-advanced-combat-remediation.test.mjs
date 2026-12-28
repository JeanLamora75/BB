import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseBlockAlternative,blockRetryWorthwhile} from '../dist/ai/v2/experimental-combat-policy.js';
test('opponent chooses die but not attacker push alternative',()=>{
 const choices=[{index:0,follow:false,value:-5},{index:0,follow:true,value:3},{index:1,follow:false,value:1}];
 assert.equal(chooseBlockAlternative(choices,c=>c.value,false),choices[2]);
 assert.equal(chooseBlockAlternative(choices,c=>c.value,true),choices[1]);
});
test('equal push values prefer no follow',()=>{
 const choices=[{index:0,follow:true,value:1},{index:0,follow:false,value:1}];
 assert.equal(chooseBlockAlternative(choices,c=>c.value,true),choices[1]);
});
test('last reroll is more valuable except near half end',()=>{
 assert.equal(blockRetryWorthwhile(-5,0,false,2),true);
 assert.equal(blockRetryWorthwhile(-5,0,false,1),false);
 assert.equal(blockRetryWorthwhile(-5,0,true,1),true);
});
