import test from 'node:test';
import assert from 'node:assert/strict';
import {placeTypes,typeFor,legacyShopMinuteSchema,schemaDefaults,schemaWithDefaults,shopTemplateSeeds} from '../../src/data-studio/services/places-core.mjs';
import {classifyPlaceTypes,removeShopCategory,migrateShopDurations,seedShopTemplates} from '../../scripts/data-studio/migrate-places.mjs';
const old={...typeFor('shop'),parameter_schema:legacyShopMinuteSchema()};
const values={stock_size:9,refresh_minutes:360,price_modifier:-5,shop_category:'blacksmith'};
test('recognize previously customized minute defaults without losing them',()=>{
 const schema=schemaWithDefaults(old,values);
 const types=placeTypes.map(t=>t.code==='shop'?{...t,parameter_schema:schema}:t);
 assert.equal(classifyPlaceTypes(types),'category');
 assert.deepEqual(removeShopCategory(schemaDefaults(schema)),{stock_size:9,refresh_minutes:360,price_modifier:-5});
 assert.throws(()=>removeShopCategory({...values,unknown:1}));
 assert.equal(classifyPlaceTypes(types.map(t=>t.code==='shop'?{...t,parameter_schema:{...schema,stock_size:{...schema.stock_size,min:-1}}}:t)),'incompatible');
});
test('migration removes only obsolete specialty and preserves IDs and defaults',async()=>{
 const calls=[];const c={query:async(sql,params)=>{calls.push([sql,params]);if(sql.startsWith('SELECT code,parameters'))return {rows:[{code:'tpl_user',parameters:values}]};if(sql.startsWith('SELECT id,parameters'))return {rows:[{id:'p_user',parameters:{...values,refresh_minutes:240}}]};if(sql.startsWith('SELECT parameter_schema'))return {rows:[{parameter_schema:schemaWithDefaults(old,values)}]};return {rows:[]};}};
 await migrateShopDurations(c,false);
 const t=calls.find(([s])=>s.startsWith('UPDATE public.place_templates'))[1];
 const p=calls.find(([s])=>s.startsWith('UPDATE public.places'))[1];
 const d=calls.find(([s])=>s.startsWith('UPDATE public.place_types'))[1][0];
 assert.deepEqual(t,['tpl_user',{stock_size:9,refresh_minutes:360,price_modifier:-5}]);
 assert.deepEqual(p,['p_user',{stock_size:9,refresh_minutes:240,price_modifier:-5}]);
 assert.deepEqual(schemaDefaults(d),t[1]);assert.ok(calls.every(([s])=>!/place_items|place_events|DELETE/.test(s)));
});
test('initial templates are category-free and legacy user templates are not duplicated',async()=>{
 const calls=[];const c={query:async(sql,params)=>{calls.push([sql,params]);return {rows:[],rowCount:1};}};
 await seedShopTemplates(c,['blacksmith']);
 const inserts=calls.filter(([s])=>s.startsWith('INSERT'));
 assert.equal(inserts.length,2);
 for(const [,params] of inserts)assert.equal(Object.hasOwn(params[4],'shop_category'),false);
 assert.ok(shopTemplateSeeds.every(t=>Object.keys(t.parameters).length===3));
});
