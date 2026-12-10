import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRecord,domain} from '../../src/data-studio/services/references.mjs';
const effect={code:'sample',type:'stat_delta',target:'character',metric:'av',reference_code:null,value:1,modality:'equipment',duration:null,duration_condition_code:null};
test('no HP, character and coach gauges, typed effects',()=>{
 assert.equal(validateRecord('effects',effect).metric,'av');
 assert.equal(validateRecord('effects',{...effect,target:'coach',metric:'popularity',modality:'instant'}).target,'coach');
 assert.throws(()=>validateRecord('effects',{...effect,type:'health_delta'}));
 assert.throws(()=>validateRecord('effects',{...effect,target:'coach'}));
 assert.throws(()=>validateRecord('effects',{...effect,modality:'matches'}));
 assert.equal(validateRecord('effects',{...effect,type:'skill_add',metric:null,value:null,reference_code:'Block'}).reference_code,'Block');
 assert.throws(()=>validateRecord('effects',{...effect,type:'injury_remove',metric:null,value:null,reference_code:'dead',modality:'instant'}));
 assert.equal(validateRecord('effects',{...effect,type:'item_add',target:'team',metric:null,value:2,reference_code:'potion',modality:'instant'}).value,2);
});
test('typed conditions and scope-aware objectives',()=>{
 const condition={code:'c',target:'character',metric:'fatigue',operator:'gte',value:70};
 assert.equal(validateRecord('conditions',condition).value,'70');
 assert.throws(()=>validateRecord('conditions',{...condition,value:101}));
 assert.throws(()=>validateRecord('conditions',{...condition,metric:'health'}));
 assert.equal(validateRecord('conditions',{...condition,metric:'skills',operator:'contains',value:'Block'}).value,'"Block"');
 const objective={code:'o',sponsor_code:null,name_key:'objectives.o.name',target:'team',metric:'touchdowns',period:'matches',period_matches:3,reward_policy:'best_tier'};
 assert.equal(validateRecord('objectives',objective).period_matches,3);
 assert.throws(()=>validateRecord('objectives',{...objective,target:'coach'}));
 assert.equal(domain.metrics.opponent_deaths.availability,'future');
 assert.equal(domain.metrics.completedPasses.availability,'conditional');
});
