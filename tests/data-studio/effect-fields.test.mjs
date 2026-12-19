import test from 'node:test';
import assert from 'node:assert/strict';
import {effectFields,setEffectField} from '../../admin/data-studio/editors/effect-fields.mjs';
test('no type hides all effect-specific inputs',()=>{const s=effectFields('','','','');assert.equal(s.selected,false);assert.equal(s.reference,null);assert.deepEqual(s.modalities,[]);});
test('all eight effect types preserve their modality rules',()=>{
 for(const t of ['item_add','item_remove','injury_add','injury_remove'])assert.deepEqual(effectFields(t,'','','').modalities,['instant']);
 for(const t of ['skill_add','skill_remove'])assert.deepEqual(effectFields(t,'','','').modalities,['permanent','matches','days','hours','equipment','condition']);
 assert.deepEqual(effectFields('medical_unavailability','character','','hours').modalities,['hours']);
 assert.deepEqual(effectFields('stat_delta','team','treasury','').modalities,['instant']);
 assert.equal(effectFields('stat_delta','character','ma','days').duration,true);
 assert.equal(effectFields('stat_delta','character','ma','condition').condition,true);
 assert.equal(effectFields('item_add','team','','days').duration,false);
});
test('reference is contextual, not a statistic',()=>{for(const t of ['item','skill','injury'])for(const action of ['add','remove'])assert.equal(effectFields(t+'_'+action,'','','').reference,t);assert.equal(effectFields('stat_delta','','','').reference,null);});
test('hidden inputs are cleared and disabled along with their companion controls',()=>{const other={disabled:false,required:true},label={hidden:false,querySelectorAll:()=>[input,other]},input={value:'old',disabled:false,required:true,closest:()=>label};setEffectField(input,false);assert.equal(input.value,'');assert.equal(input.disabled,true);assert.equal(input.required,false);assert.equal(label.hidden,true);assert.equal(other.disabled,true);setEffectField(input,true);assert.equal(input.disabled,false);assert.equal(input.required,true);});
