import test from 'node:test';
import assert from 'node:assert/strict';
import {translationChanges,copyTemplate} from '../../admin/data-studio/editors/places.mjs';
test('translation editor only writes changed nonempty values, across arbitrary languages',()=>{
 const saved={name_key:'places.arena.name',description_key:'places.arena.description'};
 const initial={en:{name:'Arena',description:'Original'},fr:{name:'Arène',description:''},ja:{name:'',description:''},ar:{name:'',description:''}};
 const draft=JSON.parse(JSON.stringify(initial));draft.ja.name='闘技場';draft.ar.description='ملعب';draft.en.description='';draft.fr.name=' Arène ';
 assert.deepEqual(translationChanges(saved,draft,initial),[{key:saved.name_key,language:'ja',value:'闘技場'},{key:saved.description_key,language:'ar',value:'ملعب'}]);
});
test('detached descriptions are not written',()=>{assert.deepEqual(translationChanges({name_key:'places.arena.name',description_key:null},{en:{name:'Arena',description:'Draft'}},{en:{name:'Arena',description:''}}),[]);});
test('applying a template never replaces identity or translation keys',()=>{
 const draft={place_type_code:'shop',name_key:'places.shop.name',description_key:'places.shop.description',destination_id:'BB-D0001',parameters:{},items:[],events:[]};
 const out=copyTemplate(draft,{code:'shop_t',place_type_code:'shop',name_key:'place_templates.shop_t.name',parameters:{stock_size:4},items:[],events:[]});
 assert.equal(out.name_key,draft.name_key);assert.equal(out.description_key,draft.description_key);assert.equal(out.destination_id,draft.destination_id);
});
