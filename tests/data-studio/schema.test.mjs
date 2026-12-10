import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applySchema,tableNames} from '../../scripts/data-studio/schema-core.mjs';
const sql=await readFile(new URL('../../data/schema/schema.sql',import.meta.url),'utf8');
test('schema declares exactly the expected tables, no destructive statements',()=>{assert.deepEqual([...sql.matchAll(/CREATE TABLE IF NOT EXISTS public\.(\w+)/g)].map(m=>m[1]),tableNames);assert.doesNotMatch(sql,/\b(DROP|TRUNCATE|DELETE FROM)\b/i);});
function fixture(database='bb_test',role='bb_owner',fail=false){const calls=[];return {calls,client:{query:async(s)=>{calls.push(s);if(s.startsWith('SELECT current_database'))return {rows:[{database,role,id:'cluster'}]};if(fail&&s===sql)throw Error('ddl');return {rows:[]};}}};}
test('applies schema and scoped grants in a transaction',async()=>{const f=fixture();await applySchema(f.client,sql,'bb_test','bb_test','cluster');assert.equal(f.calls.at(-1),'COMMIT');assert.ok(f.calls.some(s=>s.startsWith('GRANT SELECT')&&s.endsWith(' TO bb_test')));});
test('rejects crossed database and role before SQL',async()=>{const f=fixture();await assert.rejects(applySchema(f.client,sql,'bb','bb_test','cluster'));assert.equal(f.calls.length,0);});
test('rejects wrong cluster before DDL',async()=>{const f=fixture();await assert.rejects(applySchema(f.client,sql,'bb_test','bb_test','other'));assert.equal(f.calls.length,1);});
test('rolls back failed DDL',async()=>{const f=fixture('bb_test','bb_owner',true);await assert.rejects(applySchema(f.client,sql,'bb_test','bb_test','cluster'));assert.equal(f.calls.at(-1),'ROLLBACK');});
