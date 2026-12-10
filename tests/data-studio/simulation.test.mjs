import test from 'node:test';
import assert from 'node:assert/strict';
import {applyEffects,advanceMatch,simulateResolution,strength} from '../../src/data-studio/services/simulation.mjs';
const initial=()=>({health:100,base_strength:4,reputation:10,treasury:1000,active:[]});
const effect=(code,type,value,duration_matches=null,target='character')=>({code,type,value,duration_matches,target});
const hurt=effect('hurt','health_delta',-40),injury=effect('injury','strength_delta',-2,3),heal=effect('heal','health_delta',50);
test('bagarre puis potion conserve blessure et expire au troisième match',()=>{
 let s=applyEffects(initial(),[hurt,injury]).after;assert.equal(s.health,60);assert.equal(s.strength,2);
 s=applyEffects(s,[heal]).after;assert.equal(s.health,100);assert.equal(s.strength,2);
 for(let i=2;i>=0;i--){s=advanceMatch(s).after;assert.equal(s.active[0]?.remaining??0,i);assert.equal(s.strength,i?2:4);}
});
test('order matters at health bounds and no input mutation',()=>{const s=Object.freeze({...initial(),active:Object.freeze([])});assert.equal(applyEffects(s,[heal,hurt]).after.health,60);assert.equal(applyEffects(s,[hurt,heal]).after.health,100);assert.equal(s.health,100);});
test('temporary modifiers stack and expire independently',()=>{let s=applyEffects(initial(),[injury,effect('short','strength_delta',3,1),effect('permanent','strength_delta',1)]).after;assert.equal(s.strength,6);s=advanceMatch(s).after;assert.equal(s.strength,3);s=advanceMatch(advanceMatch(s).after).after;assert.equal(s.strength,5);});
test('no effect, invalid state and rejected debit',()=>{const s=initial();assert.equal(applyEffects(s,[]).after.strength,4);assert.throws(()=>applyEffects({...s,health:101},[]));assert.throws(()=>applyEffects(s,[hurt,effect('debit','treasury_delta',-2000,null,'team')]));assert.equal(s.health,100);});
test('resolution reads definitions only and uses association order',async()=>{const calls=[];const db={query:async(sql,params)=>{calls.push(sql);assert.deepEqual(params,[['hurt','injury']]);return {rows:[injury,hurt]};}};const input={resolution:{code:'fixed',method:'fixed',dice_sides:null},outcomes:[{code:'one',effects:['hurt','injury']}],forcedCode:'one',state:initial()};const p=await simulateResolution(db,input);assert.deepEqual(p.trace.map(x=>x.code),['hurt','injury']);assert.equal(p.after.strength,2);assert.equal(p.after.health,60);assert.equal(calls.length,1);assert.match(calls[0],/^SELECT/);});
test('unknown effect rejected even on unselected face',async()=>{const db={query:async()=>({rows:[hurt]})};await assert.rejects(simulateResolution(db,{resolution:{code:'d2',method:'dice',dice_sides:2},outcomes:[{code:'a',face:1,effects:['hurt']},{code:'b',face:2,effects:['missing']}],forcedCode:'a',state:initial()}));});
