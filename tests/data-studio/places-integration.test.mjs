import test from 'node:test';
import assert from 'node:assert/strict';
import {migratePlacesOnClient} from '../../scripts/data-studio/migrate-places.mjs';
import {placeTypes,placeTables,placeColumns} from '../../src/data-studio/services/places-core.mjs';
import {savePlace} from '../../src/data-studio/services/places.mjs';
import {validateConfig} from '../../src/data-studio/services/localization.mjs';
const types={created_at:'timestamp with time zone',parameters:'jsonb',parameter_schema:'jsonb',selection_weight:'integer',price_modifier:'numeric',probability_override:'numeric'};
function fixture(state){
 const calls=[],client={query:async(sql,params)=>{
  calls.push([sql,params]);
  if(sql.startsWith('SELECT current_database'))return {rows:[{database:'bb',role:'bb_owner',owner:'bb_owner',id:'cluster'}]};
  if(sql.includes('information_schema.tables'))return {rows:(state==='ready'?placeTables:state==='partial'?['places']:[]).map(table_name=>({table_name}))};
  if(sql.includes('information_schema.columns'))return {rows:Object.entries(placeColumns).flatMap(([table_name,cs])=>cs.map(column_name=>({table_name,column_name,data_type:types[column_name]??'text'})))};
  if(sql.startsWith('SELECT code,family'))return {rows:placeTypes};
  if(sql.startsWith('INSERT INTO public.place_templates'))return {rows:[],rowCount:1};
  if(sql.includes('has_table_privilege'))return {rows:[{ok:state!=='rights'}]};
  return {rows:[]};
 }};
 return {client,calls};
}
test('first migration seeds five types and three templates; repeat is non-destructive',async()=>{
 for(const state of ['fresh','ready']){
  const f=fixture(state);assert.equal(await migratePlacesOnClient(f.client,'bb','cluster'),state==='fresh'?'created':'ready');
  assert.equal(f.calls.filter(([s])=>s.startsWith('INSERT INTO public.place_types')).length,state==='fresh'?1:0);
  assert.equal(f.calls.filter(([s])=>s.startsWith('INSERT INTO public.place_templates')).length,state==='fresh'?3:0);
  assert.equal(f.calls.at(-1)[0],'COMMIT');
 }
});
test('partial schema or incomplete permissions causes rollback',async()=>{
 for(const state of ['partial','rights']){
  const f=fixture(state);await assert.rejects(migratePlacesOnClient(f.client,'bb','cluster'));assert.equal(f.calls.at(-1)[0],'ROLLBACK');
 }
});
test('save uses one transaction with owner-specific association keys',async()=>{
 const calls=[];let transactions=0;
 const db={transaction:async fn=>{transactions++;return fn({query:async(sql,params)=>{calls.push([sql,params]);if(sql.startsWith('SELECT * FROM public.places'))return {rows:[{id:'shop_one'}]};if(sql.startsWith('SELECT place_type_code'))return {rows:[{place_type_code:'shop'}]};return {rows:[]};}});}};
 const draft={id:'shop_one',place_type_code:'shop',destination_id:'BB-D0001',parameters:{stock_size:4,refresh_minutes:4320,price_modifier:0},items:[{item_code:'potion',selection_weight:2,price_modifier:0}],events:[{event_code:'discount',context_code:'purchase',selection_mode:'independent',probability_override:20}]};
 await savePlace(db,'places',draft,'shop_one');assert.equal(transactions,1);
 assert.ok(calls.some(([s])=>s.includes('ON CONFLICT(place_id,item_code)')));
 assert.ok(calls.some(([s])=>s.includes('ON CONFLICT(place_id,event_code,context_code)')));
 assert.ok(calls.every(([s])=>!s.includes('UPDATE public.place_templates')));
});
test('localization accepts seventeen configured languages without schema changes',()=>{
 const codes=['en','fr','de','es','it','pt','nl','pl','cs','sk','sv','da','fi','tr','ja','ko','ar'];
 const languages=codes.map(code=>({code,label:code,locale:code}));
 assert.equal(validateConfig({defaultLanguage:'en',languages,domains:['place_types','place_templates','places','place_parameters','place_ui']}).languages.length,17);
});
