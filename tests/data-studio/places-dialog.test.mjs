import test from 'node:test';
import assert from 'node:assert/strict';
import {firstInvalidControl,copyTemplate,translationChanges} from '../../admin/data-studio/editors/places.mjs';
test('validation finds first invalid enabled control, including inactive tab fields',()=>{
 const ignored={willValidate:false,validity:{valid:false}},valid={willValidate:true,validity:{valid:true}},invalid={willValidate:true,validity:{valid:false}};
 assert.equal(firstInvalidControl({querySelectorAll:()=>[ignored,valid,invalid]}),invalid);
 assert.equal(firstInvalidControl({querySelectorAll:()=>[ignored,valid]}),null);
});
test('tabular editing does not alter template copy semantics',()=>{
 const a={place_type_code:'shop',id:'place_1',parameters:{stock_size:1},items:[],events:[]};
 const b={code:'tpl_1',place_type_code:'shop',parameters:{stock_size:3},items:[{item_code:'potion'}],events:[]};
 const result=copyTemplate(a,b);result.parameters.stock_size=5;assert.equal(b.parameters.stock_size,3);assert.equal(result.id,a.id);
});
test('translation changes remain independent of displayed language',()=>{
 const saved={name_key:'places.arena.name',description_key:null};
 assert.deepEqual(translationChanges(saved,{fr:{name:'Arène',description:''},ja:{name:'闘技場',description:''}},{fr:{name:'Arène',description:''},ja:{name:'',description:''}}),[{key:saved.name_key,language:'ja',value:'闘技場'}]);
});
