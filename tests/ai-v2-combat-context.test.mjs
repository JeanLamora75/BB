import test from 'node:test';
import assert from 'node:assert/strict';
import {combatContext,combatObjectives} from '../dist/ai/v2/combat-context.js';
const view={side:0,attackX:25,ball:{kind:'loose',cell:10},players:[],used:[],blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,turnover:false,teamRerollAvailable:true};
test('unknown stocks are not zero and clock is unknown',()=>{
 const c=combatContext(view);
 assert.equal(c.resources.rerollStock,null);
 assert.equal(c.resources.bribes,null);
 assert.equal(c.lastTurn,null);
});
test('known stock and last turn are explicit',()=>{
 const c=combatContext({...view,match:{half:1,turns:[8,7],turnsPerHalf:8,score:[1,0]}},{rerolls:[0,2],bribes:[1,0]});
 assert.equal(c.resources.rerollStock,0);
 assert.equal(c.resources.bribes,1);
 assert.equal(c.lastTurn,true);
 assert.equal(c.margin,1);
});
test('invalid stock rejected',()=>assert.throws(()=>combatContext(view,{rerolls:[-1,2]}),RangeError));
test('end turn remains a distinct objective',()=>assert.deepEqual(combatObjectives(view,{kind:'end-turn',reason:'choice'}),['end-turn']));
