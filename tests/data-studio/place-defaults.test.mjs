import test from 'node:test';
import assert from 'node:assert/strict';
import {typeFor,schemaWithDefaults,schemaDefaults,legacyShopSchema,placeTypes,daysToMinutes} from '../../src/data-studio/services/places-core.mjs';
import {classifyPlaceTypes,convertShopDuration,migrateShopDurations} from '../../scripts/data-studio/migrate-places.mjs';
import {savePlaceDefaults} from '../../src/data-studio/services/places.mjs';
import {durationMinutes,durationParts} from '../../admin/data-studio/editors/places.mjs';
test('four and six hours and other units are lossless',()=>{
 assert.equal(durationMinutes('4','hours'),240);assert.equal(durationMinutes('6','hours'),360);
 assert.equal(durationMinutes('3','days'),4320);assert.equal(durationMinutes('2','weeks'),20160);
 assert.deepEqual(durationParts(360),{unit:'hours',value:6});assert.deepEqual(durationParts(90),{unit:'minutes',value:90});
 assert.equal(durationMinutes('0','hours'),null);assert.equal(durationMinutes('1.5','hours'),null);
});
test('historical days preserve values without changing other parameters',()=>{
 assert.deepEqual(convertShopDuration({stock_size:8,refresh_days:3,price_modifier:-5,shop_category:'blacksmith'}),{shop_category:'blacksmith',stock_size:8,refresh_minutes:4320,price_modifier:-5});
 assert.throws(()=>daysToMinutes(2147483647));assert.throws(()=>convertShopDuration({refresh_days:3,refresh_minutes:4}));
});
test('defaults are editable without altering metadata; restart accepts custom defaults',()=>{
 const shop=typeFor('shop'),values={...schemaDefaults(shop.parameter_schema),stock_size:12,refresh_minutes:360,price_modifier:-10};
 const changed=schemaWithDefaults(shop,values);
 assert.equal(changed.stock_size.default,12);assert.equal(changed.stock_size.min,0);
 assert.equal(classifyPlaceTypes(placeTypes.map(t=>t.code==='shop'?{...t,parameter_schema:changed}:t)),'current');
 assert.equal(classifyPlaceTypes(placeTypes.map(t=>t.code==='shop'?{...t,parameter_schema:{...changed,stock_size:{...changed.stock_size,min:-1}}}:t)),'incompatible');
 assert.throws(()=>schemaWithDefaults(shop,{...values,refresh_minutes:0}));
 assert.throws(()=>schemaWithDefaults(shop,{...values,extra:true}));
});
test('five old types are recognized as days schema',()=>{assert.equal(classifyPlaceTypes(placeTypes.map(t=>t.code==='shop'?{...t,parameter_schema:legacyShopSchema()}:t)),'days');});
test('saving defaults updates only the type row and preserves existing records',async()=>{
 const calls=[];const db={query:async(sql,params)=>{calls.push([sql,params]);return {rows:[{code:'shop',parameter_schema:params[1]}]};}};
 const defaults={...schemaDefaults(typeFor('shop').parameter_schema),refresh_minutes:240};
 const saved=await savePlaceDefaults(db,'shop',{defaults});
 assert.equal(saved.parameter_schema.refresh_minutes.default,240);assert.equal(calls.length,1);assert.ok(calls[0][0].startsWith('UPDATE public.place_types SET parameter_schema='));
});
test('duration migration updates existing templates and places plus reference schema',async()=>{
 const calls=[];const db={query:async(sql,params)=>{calls.push([sql,params]);if(sql.startsWith('SELECT code,parameters'))return {rows:[{code:'tpl_1',parameters:{stock_size:4,refresh_days:2,price_modifier:0}}]};if(sql.startsWith('SELECT id,parameters'))return {rows:[{id:'p_1',parameters:{stock_size:8,refresh_days:1,price_modifier:5}}]};if(sql.startsWith('SELECT parameter_schema'))return {rows:[{parameter_schema:legacyShopSchema()}]};return {rows:[]};}};
 await migrateShopDurations(db);
 assert.equal(calls.find(([s])=>s.startsWith('UPDATE public.place_templates'))[1][1].refresh_minutes,2880);
 assert.equal(calls.find(([s])=>s.startsWith('UPDATE public.places'))[1][1].refresh_minutes,1440);
 assert.equal(calls.find(([s])=>s.startsWith('UPDATE public.place_types'))[1][0].refresh_minutes.default,4320);
});
