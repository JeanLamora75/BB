import test from 'node:test';
import assert from 'node:assert/strict';
import {assertTrainingFatigue} from '../../server/club/training-resolution.mjs';
import {trainingChanges} from '../../server/club/training-state.mjs';
test('REV07 fatigue exactly 100 allowed, overflow rejected',()=>{
 assert.doesNotThrow(()=>assertTrainingFatigue(95,5));
 assert.throws(()=>assertTrainingFatigue(96,5),{status:409});
 for(const cost of [0,-1,1.5,NaN])assert.throws(()=>assertTrainingFatigue(50,cost),{status:409});
});
test('REV01 temporary injury does not overwrite existing injury',()=>{
 const before={ma:6,st:3,ag:3,av:8,fatigue:15,morale:70,popularity:10,treasury:1000,coach_popularity:0,inventory:{},skills:[],injuries:['broken_ribs'],active:[]};
 const medical={origin:'training',target:'character',type:'medical_unavailability',modality:'hours',expires_at:'2026-01-01T14:00:00Z'};
 const after={...before,injuries:['broken_ribs','bruise'],active:[medical]};
 const result=trainingChanges(before,after);
 assert.equal(result.player.injury_code,'broken_ribs');
 assert.equal(result.player.active_effects[0].injury_code,'bruise');
 assert.equal(medical.injury_code,undefined);
 assert.throws(()=>trainingChanges(before,{...after,active:[]}),{status:409});
});
