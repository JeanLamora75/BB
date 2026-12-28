import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tablesFor} from '../../scripts/data-studio/schema-core.mjs';
import {inspectSponsorsImages,checkStartupPair,migrateSponsorsImagesOnClient} from '../../scripts/data-studio/sponsors-images-core.mjs';

import {inspectMigrationPair,migrateSponsorsImages} from '../../scripts/data-studio/migrate-sponsors-images-v1.mjs';

const ddl=await readFile(new URL('../../data/schema/sponsors-images-v1.sql',import.meta.url),'utf8');
const schema=await readFile(new URL('../../data/schema/schema.sql',import.meta.url),'utf8');
const columns=[['items','icon_file'],['items','illustration_file'],['sponsors','description_key'],['sponsors','slogan_key'],['sponsors','logo_file'],['sponsors','origin_destination_id'],['sponsors','reach']];
const checks=[...ddl.matchAll(/ADD CONSTRAINT (\w+) CHECK \((.+)\)[,;]/g)].map(([,name,expression])=>({table_name:name.startsWith('items_')?'items':'sponsors',name,expression,type:'c',validated:true,noinherit:false}));
function fixture(database,{state='legacy',id='isolated',fail=false,wrong=false}={}){
 const calls=[];let current=state;
 const client={connect:async()=>{},end:async()=>{},query:async(sql)=>{
  calls.push(sql);
  if(sql.startsWith('SELECT current_database'))return {rows:[{database,role:'bb_owner',owner:'bb_owner',id}]};
  if(sql.includes('FROM pg_class c JOIN'))return {rows:current==='fresh'?[]:tablesFor(database).map(name=>({name,kind:'r',owner:'bb_owner'}))};
  if(sql.includes("to_regclass('bb_game.migrations')"))return {rows:[{present:false}]};
  if(sql.includes('FROM information_schema.columns'))return {rows:(current==='legacy'?[]:current==='partial'?columns.slice(0,1):columns).map(([table_name,column_name],i)=>({table_name,column_name,data_type:wrong&&i===0?'integer':'text',is_nullable:'YES',column_default:null,is_identity:'NO',is_generated:'NEVER'}))};
  if(sql.includes('FROM pg_constraint'))return {rows:current==='ready'?checks:[]};
  if(sql===ddl){current='ready';return {rows:[]};}
  if(sql.includes('has_table_privilege'))return {rows:[{ok:!fail}]};
  return {rows:[]};
 }};
 return {client,calls};
}
test('exactly seven additive columns, same named checks in fresh schema, no destructive statements',()=>{
 assert.deepEqual([...ddl.matchAll(/ADD COLUMN (\w+) text/g)].map(m=>m[1]),columns.map(c=>c[1]));
 assert.equal(checks.length,4);for(const c of checks)assert.ok(schema.includes('CONSTRAINT '+c.name+' CHECK ('+c.expression+')'));
 assert.doesNotMatch(ddl,/\b(CREATE TABLE|DROP|TRUNCATE|UPDATE|DELETE)\b/i);
});
test('recognizes fresh, legacy, complete and incompatible partial schemas',async()=>{
 for(const [state,expected] of [['fresh','fresh'],['legacy','legacy'],['ready','ready'],['partial','incompatible']])assert.equal(await inspectSponsorsImages(fixture('bb',{state}).client,'bb'),expected);
 assert.equal(await inspectSponsorsImages(fixture('bb',{state:'ready',wrong:true}).client,'bb'),'incompatible');
});
test('startup blocks either legacy or partial database before any DDL',async()=>{
 for(const state of ['legacy','partial']){
  const a=fixture('bb_test',{state:'ready'}),b=fixture('bb',{state});
  await assert.rejects(checkStartupPair(d=>d==='bb'?b.client:a.client,'isolated'),/BB-DATA-003/);
  assert.ok([...a.calls,...b.calls].every(s=>!s.startsWith('ALTER')));
 }
});
test('startup accepts fresh or ready business database only',async()=>{
 for(const state of ['fresh','ready'])assert.deepEqual(await checkStartupPair(d=>{assert.equal(d,'bb');return fixture(d,{state}).client;},'isolated'),[state]);
});
test('legacy migration is locked and commits, ready replay does not run DDL',async()=>{
 for(const state of ['legacy','ready']){
  const f=fixture('bb',{state});
  assert.equal(await migrateSponsorsImagesOnClient(f.client,'bb','isolated'),state==='legacy'?'migrated':'ready');
  assert.equal(f.calls.includes(ddl),state==='legacy');
  assert.ok(f.calls.includes('SELECT pg_advisory_xact_lock(55433,5)'));assert.equal(f.calls.at(-1),'COMMIT');
 }
});
test('wrong identity, partial schema and failed postcondition roll back',async()=>{
 for(const options of [{id:'foreign'},{state:'partial'},{fail:true}]){
  const f=fixture('bb',options);
  await assert.rejects(migrateSponsorsImagesOnClient(f.client,'bb','isolated'),/BB-DATA-003/);
  assert.equal(f.calls.at(-1),'ROLLBACK');
  if(!options.fail)assert.ok(!f.calls.includes(ddl));
 }
});

test('diagnostic reports both schema states without DDL; fresh database is left to normal bootstrap',async()=>{
 const a=fixture('bb_test',{state:'fresh'}),b=fixture('bb',{state:'legacy'});
 const factory=d=>d==='bb'?b.client:a.client,logs=[];
 assert.deepEqual((await inspectMigrationPair('isolated',factory,s=>logs.push(s))).map(s=>s.state),['fresh','legacy']);
 assert.ok(logs.some(s=>s.includes('bb_test : fresh')));
 assert.ok([...a.calls,...b.calls].every(s=>!s.startsWith('ALTER')));
 const result=await migrateSponsorsImages('isolated',factory);
 assert.match(result[0].state,/^fresh/);
 assert.equal(result[1].state,'migrated');
 assert.ok(!a.calls.includes(ddl));assert.ok(b.calls.includes(ddl));
});
test('incompatible schema blocks both databases before migration',async()=>{
 const a=fixture('bb_test',{state:'legacy'}),b=fixture('bb',{state:'partial'});
 await assert.rejects(migrateSponsorsImages('isolated',d=>d==='bb'?b.client:a.client),/BB-DATA-003/);
 assert.ok(!a.calls.includes(ddl)&&!b.calls.includes(ddl));
});
