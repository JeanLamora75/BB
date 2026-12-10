import test from 'node:test';
import assert from 'node:assert/strict';
import {applyEffects,advanceMatch,advance,simulateResolution,initialState} from '../../src/data-studio/services/simulation.mjs';
const e=(code,metric,value,modality='instant',duration=null,target='character')=>({code,type:'stat_delta',metric,value,modality,duration,target,reference_code:null,duration_condition_code:null});
const injury={...e('injury',null,null),type:'injury_add',reference_code:'broken_ribs'};
test('injury distinct from fatigue, no HP',()=>{let s=applyEffects(initialState(),[injury,e('fatigue','fatigue',-20)]).after;assert.deepEqual(s.injuries,['broken_ribs']);assert.equal(s.fatigue,30);assert.equal(s.st,4);assert.equal(Object.hasOwn(s,'health'),false);});
test('match and day durations independent',()=>{let s=applyEffects(initialState(),[e('st','st',-2,'matches',2),e('av','av',1,'days',1)]).after;assert.equal(s.effective.st,2);assert.equal(s.effective.av,10);s=advance(s,'days').after;assert.equal(s.effective.av,9);assert.equal(s.effective.st,2);s=advanceMatch(advanceMatch(s).after).after;assert.equal(s.effective.st,4);});
test('effect order and no mutation',()=>{const s=initialState();assert.equal(applyEffects(s,[e('a','fatigue',80),e('b','fatigue',-30)]).after.fatigue,70);assert.equal(s.fatigue,50);});
test('resolution reads definitions only and respects association order',async()=>{const a=e('a','fatigue',80),b=e('b','fatigue',-30);const db={query:async(sql,params)=>{assert.match(sql,/^SELECT/);assert.deepEqual(params,[['a','b']]);return {rows:[b,a]};}};const p=await simulateResolution(db,{resolution:{code:'fixed',method:'fixed',dice_sides:null},outcomes:[{code:'one',effects:['a','b']}],forcedCode:'one',state:initialState()});assert.equal(p.after.fatigue,70);});
