import test from 'node:test';
import assert from 'node:assert/strict';
import {copyTemplate} from '../../admin/data-studio/editors/places.mjs';
test('template applies only parameters and associations, with independent copies',()=>{
 const draft={id:'my_place',name_key:'places.my_place.name',description_key:'places.my_place.description',destination_id:'BB-D0001',illustration_file:'foo.png',place_type_code:'shop',parameters:{stock_size:1},items:[],events:[]};
 const template={code:'general',place_type_code:'shop',parameters:{stock_size:4},items:[{item_code:'potion',selection_weight:1}],events:[{event_code:'sale'}]};
 const applied=copyTemplate(draft,template);
 assert.equal(applied.id,draft.id);assert.equal(applied.destination_id,draft.destination_id);assert.equal(applied.name_key,draft.name_key);assert.equal(applied.description_key,draft.description_key);assert.equal(applied.illustration_file,draft.illustration_file);assert.equal(applied.template_code,'general');
 applied.parameters.stock_size=2;applied.items[0].selection_weight=9;applied.events.pop();
 assert.equal(template.parameters.stock_size,4);assert.equal(template.items[0].selection_weight,1);assert.equal(template.events.length,1);assert.equal(draft.parameters.stock_size,1);
});
test('template of a different type cannot be applied',()=>assert.throws(()=>copyTemplate({place_type_code:'shop'},{place_type_code:'stadium'})));
