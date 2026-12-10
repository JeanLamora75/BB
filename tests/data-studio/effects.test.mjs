import test from 'node:test';
import assert from 'node:assert/strict';
import {previewEffect} from '../../src/data-studio/services/effects.mjs';
import {initialState} from '../../src/data-studio/services/simulation.mjs';
const e=(metric,value,target='character',modality='instant',duration=null)=>({code:'test',type:'stat_delta',metric,value,target,modality,duration,reference_code:null,duration_condition_code:null});
test('gauge bounds and coach distinct',()=>{const s=initialState();assert.equal(previewEffect(e('fatigue',-80),s).after.fatigue,0);assert.equal(previewEffect(e('morale',80),s).after.morale,100);const p=previewEffect(e('popularity',5,'coach'),s);assert.equal(p.after.coach_popularity,15);assert.equal(p.after.popularity,10);});
test('duration and treasury',()=>{const s=initialState(),p=previewEffect(e('st',-2,'character','matches',3),s);assert.equal(p.after.effective.st,2);assert.equal(p.after.st,4);assert.equal(p.after.active[0].remaining,3);assert.equal(previewEffect(e('treasury',1500,'team'),s).after.treasury,2500);assert.throws(()=>previewEffect(e('treasury',-1500,'team'),s));assert.equal(s.st,4);});
test('invalid HP and invalid state rejected',()=>{assert.throws(()=>previewEffect({...e('st',1),type:'health_delta'},initialState()));assert.throws(()=>previewEffect(e('fatigue',1),{...initialState(),fatigue:101}));});
