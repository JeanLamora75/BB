import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applySchema,businessTables,qualificationTables,tableNames} from '../../scripts/data-studio/schema-core.mjs';
const sql=await readFile(new URL('../../data/schema/schema.sql',import.meta.url),'utf8');
const qual=await readFile(new URL('../../data/schema/qualification.sql',import.meta.url),'utf8');
test('12 business and 11 qualification tables, no destructive DDL in definitions',()=>{
 for(const [s,n] of [[sql,[...businessTables,'event_effects']],[qual,qualificationTables]]){
  assert.equal(n.length,s===sql?12:11);
  const declarations=[...s.matchAll(/CREATE TABLE IF NOT EXISTS public\.(\w+)/g)].map(m=>m[1]);
  assert.deepEqual([...new Set(declarations)],n);
  assert.ok(declarations.every((name,i)=>declarations.indexOf(name)===i||name==='event_effects'));
  const safe=s.replace(/ALTER TABLE public\.triggers DROP CONSTRAINT IF EXISTS triggers_type_check;/g,'').replace(/ALTER TABLE public\.resolutions DROP CONSTRAINT IF EXISTS resolutions_method_check;/g,'');
  assert.doesNotMatch(safe,/\b(DROP|TRUNCATE|DELETE FROM)\b/i);
 }
});
function fixture({database='bb_test',role='bb_owner',fail=false,occupied=false,existing=[],dependency=false}={}){
 const calls=[];return {calls,client:{query:async(s)=>{
 calls.push(s);
 if(s.startsWith('SELECT current_database'))return {rows:[{database,role,id:'cluster'}]};
 if(s.includes('FROM pg_class'))return {rows:existing.map(name=>({name,kind:'r',owner:'bb_owner'}))};
 if(s.startsWith('SELECT EXISTS'))return {rows:[{occupied}]};
 if(dependency&&s.startsWith('DROP TABLE'))throw Error('dependency');
 if(fail&&s===sql)throw Error('ddl');
 if(s.includes('pg_get_serial_sequence'))return {rows:Array.from({length:9},(_,i)=>({name:'public.sim_test_id_seq'}))};
 if(s.includes('information_schema.tables'))return {rows:(database==='bb'?businessTables:tableNames).map(table_name=>({table_name}))};
 return {rows:[]};}}};
}
test('qualification applies both definitions without drop',async()=>{const f=fixture();await applySchema(f.client,sql,'bb_test','bb_test','cluster',qual);assert.ok(f.calls.includes(qual));assert.ok(!f.calls.some(s=>s.startsWith('DROP')));assert.equal(f.calls.at(-1),'COMMIT');});
test('business removes only empty known tables under lock',async()=>{const f=fixture({database:'bb',existing:qualificationTables});assert.equal(await applySchema(f.client,sql,'bb','bb_app','cluster'),11);assert.ok(f.calls.some(s=>s.startsWith('LOCK TABLE')));assert.ok(f.calls.some(s=>s.startsWith('DROP TABLE')&&s.endsWith(' RESTRICT')));assert.ok(!f.calls.includes(qual));assert.equal(f.calls.at(-1),'COMMIT');});
test('business rerun never drops absent tables',async()=>{const f=fixture({database:'bb'});assert.equal(await applySchema(f.client,sql,'bb','bb_app','cluster'),0);assert.ok(!f.calls.some(s=>s.startsWith('DROP')));});
test('occupied qualification table blocks migration',async()=>{const f=fixture({database:'bb',existing:qualificationTables,occupied:true});await assert.rejects(applySchema(f.client,sql,'bb','bb_app','cluster'),/donnees/);assert.ok(!f.calls.some(s=>s.startsWith('DROP')));assert.equal(f.calls.at(-1),'ROLLBACK');});
test('external dependency causes rollback',async()=>{const f=fixture({database:'bb',existing:qualificationTables,dependency:true});await assert.rejects(applySchema(f.client,sql,'bb','bb_app','cluster'),/dependency/);assert.equal(f.calls.at(-1),'ROLLBACK');});
test('rejects crossed database and role before SQL',async()=>{const f=fixture();await assert.rejects(applySchema(f.client,sql,'bb','bb_test','cluster'));assert.equal(f.calls.length,0);});
test('rejects wrong cluster before DDL',async()=>{const f=fixture();await assert.rejects(applySchema(f.client,sql,'bb_test','bb_test','other',qual));assert.equal(f.calls.length,1);});
test('rolls back failed DDL',async()=>{const f=fixture({fail:true});await assert.rejects(applySchema(f.client,sql,'bb_test','bb_test','cluster',qual));assert.equal(f.calls.at(-1),'ROLLBACK');});
