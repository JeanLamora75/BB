import test from 'node:test';
import assert from 'node:assert/strict';
import {pilot} from '../../lab/world/assets/geometry/pilot.mjs';
import {geographySeed,geographyInventory,geographyKey} from '../../scripts/data-studio/geography-core.mjs';
test('geography preserves the complete pilot and special territories',()=>{const s=geographySeed(pilot);assert.deepEqual([s.regions.length,s.territories.length,s.destinations.length],[12,55,340]);assert.deepEqual(s.territories.filter(t=>!t.region_id).map(t=>t.id),['DC']);assert.equal(s.territories.filter(t=>!t.reference_name).length,4);assert.deepEqual(s.destinations.map(d=>d.id),pilot.destinations.map(d=>d.id));});
test('inventory rejects partial migrations',()=>{assert.equal(geographyInventory([]),'absent');assert.equal(geographyInventory(['regions']),'partial');assert.equal(geographyInventory(['regions','territories','destinations']),'complete');});
test('geography keys preserve immutable identity in translation format',()=>assert.equal(geographyKey('destinations','BB-D0001'),'destinations.bb_d0001.name'));

import {validCode,validGeographyKey,assertCapital} from '../../src/data-studio/services/geography.mjs';
import {validateRecord,listRecords,saveRecord,deleteRecord} from '../../src/data-studio/services/references.mjs';
import {previewCsv,serializeCsv} from '../../src/data-studio/services/csv.mjs';
const dest={code:'BB-D0001',territory_id:'CA',american_name:'Test',name_key:'destinations.bb_d0001.name',description_key:null,category:'M',illustration_file:null};
test('geography codes are stable and separate from ordinary references',()=>{assert.equal(validCode('destinations','BB-D0001'),true);assert.equal(validCode('items','BB-D0001'),false);assert.equal(validCode('territories','IND-01'),true);assert.equal(validGeographyKey('destinations',dest.name_key),true);assert.equal(validGeographyKey('destinations','destinations.BB-D0001.name'),false);});
test('geographic record validation retains all fields and rejects invalid category and ID changes',()=>{assert.deepEqual(validateRecord('destinations',dest),dest);assert.throws(()=>validateRecord('destinations',{...dest,category:'X'}));assert.throws(()=>validateRecord('destinations',dest,'BB-D0002'));});
test('capital must belong to the territory',async()=>{const db={query:async()=>({rows:[{territory_id:'CA'}]})};await assertCapital(db,{code:'CA',capital_destination_id:dest.code});await assert.rejects(assertCapital(db,{code:'TX',capital_destination_id:dest.code}),/capitale/);});
test('geography CRUD uses ID alias, rejects deletes and preserves sponsor references',async()=>{const queries=[];const db={query:async(s,v)=>{queries.push([s,v]);return {rows:[{code:dest.code}],rowCount:1};}};await listRecords(db,'destinations');await saveRecord(db,'destinations',dest);await saveRecord(db,'destinations',dest,dest.code);await assert.rejects(deleteRecord(db,'destinations',dest.code),/Suppression/);assert.match(queries[0][0],/SELECT id AS code/);assert.match(queries[1][0],/INSERT INTO public.destinations \(id,/);assert.match(queries[2][0],/WHERE id=\$1 RETURNING id AS code/);assert.equal(queries.length,3);});
test('CSV accepts stable IDs and reports unknown territories before import',async()=>{const text=serializeCsv('destinations',[dest]);const db={query:async s=>({rows:s.includes('public.territories')?[{code:'CA'}]:[]})};let p=await previewCsv(db,'destinations',text);assert.equal(p.counts.add,1);p=await previewCsv(db,'destinations',text.replace(';CA;',';TX;'));assert.equal(p.counts.error,1);});

import {migrateGeographyOnClient} from '../../scripts/data-studio/migrate-geography.mjs';
function migrationFixture({mode='fresh'}={}){
 const calls=[],seed=geographySeed(pilot),columns=Object.entries({
  regions:['id','reference_name','name_key','description_key','created_at'],
  territories:['id','region_id','reference_name','name_key','description_key','capital_destination_id','coat_of_arms_file','created_at'],
  destinations:['id','territory_id','american_name','name_key','description_key','category','illustration_file','created_at']
 }).flatMap(([table_name,keys])=>keys.map(column_name=>({table_name,column_name,data_type:column_name==='created_at'?'timestamp with time zone':'text'})));
 const client={query:async(sql,params)=>{
  calls.push(sql);
  if(sql.startsWith('SELECT current_database'))return {rows:[{database:'bb',role:'bb_owner',owner:'bb_owner',id:'cluster'}]};
  if(sql.includes('information_schema.tables'))return {rows:(mode==='ready'?['regions','territories','destinations']:mode==='partial'?['regions']:[]).map(table_name=>({table_name}))};
  if(sql.includes('information_schema.columns'))return {rows:columns};
  if(sql.includes('has_table_privilege'))return {rows:[{ok:mode!=='bad-rights'}]};
  if(sql.startsWith('INSERT INTO')){
   if(mode==='failed-insert')throw Error('insert failed');
   const table=sql.match(/^INSERT INTO public\.(\w+)/)[1];assert.deepEqual(JSON.parse(params[0]),seed[table]);
  }
  return {rows:[]};
 }};
 return {client,calls};
}
test('first geography migration creates and imports atomically',async()=>{const f=migrationFixture();assert.equal(await migrateGeographyOnClient(f.client,'bb','cluster'),'created');assert.equal(f.calls.filter(s=>s.startsWith('INSERT INTO')).length,3);assert.equal(f.calls.at(-1),'COMMIT');});
test('existing complete geography never reimports or overwrites edits',async()=>{const f=migrationFixture({mode:'ready'});assert.equal(await migrateGeographyOnClient(f.client,'bb','cluster'),'ready');assert.equal(f.calls.filter(s=>s.startsWith('INSERT INTO')).length,0);assert.equal(f.calls.at(-1),'COMMIT');});
for(const mode of ['partial','failed-insert','bad-rights','wrong-cluster'])test('geography migration fails safely: '+mode,async()=>{const f=migrationFixture({mode});await assert.rejects(migrateGeographyOnClient(f.client,'bb',mode==='wrong-cluster'?'foreign':'cluster'));assert.equal(f.calls.at(-1),'ROLLBACK');});
