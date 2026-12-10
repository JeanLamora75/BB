import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateDatabaseNames } from '../../scripts/data-studio/database-migration.mjs';
function fixture(names,active=[],fail=false){
 const calls=[];
 return {calls,client:{query:async(sql,args)=>{calls.push(sql);if(sql.includes('datname AS name'))return {rows:names.map(n=>typeof n==='string'?{name:n,owner:'bb_owner'}:n)};if(sql.includes('pg_stat_activity'))return {rows:active};if(fail&&sql.includes('bb_spike_test RENAME'))throw Error('rename failed');return {rows:[]};}}};
}
test('renames both databases in one transaction',async()=>{const f=fixture(['bb_spike','bb_spike_test']);assert.equal(await migrateDatabaseNames(f.client),2);assert.deepEqual(f.calls.filter(s=>s.startsWith('ALTER')),['ALTER DATABASE bb_spike RENAME TO bb','ALTER DATABASE bb_spike_test RENAME TO bb_test']);assert.equal(f.calls.at(-1),'COMMIT');});
test('already migrated or fresh installation is a no-op',async()=>{for(const n of [[],['bb','bb_test']]){const f=fixture(n);assert.equal(await migrateDatabaseNames(f.client),0);assert.ok(!f.calls.some(s=>s.startsWith('ALTER')));}});
test('resumes a partially renamed pair',async()=>{const f=fixture(['bb','bb_spike_test']);assert.equal(await migrateDatabaseNames(f.client),1);});
test('collision blocks both renames',async()=>{const f=fixture(['bb_spike','bb_spike_test','bb_test']);await assert.rejects(migrateDatabaseNames(f.client),/collision/);assert.ok(!f.calls.some(s=>s.startsWith('ALTER')));assert.equal(f.calls.at(-1),'ROLLBACK');});
test('active connection prevents renaming',async()=>{const f=fixture(['bb_spike'],[{datname:'bb_spike'}]);await assert.rejects(migrateDatabaseNames(f.client),/connexions actives/);assert.ok(!f.calls.some(s=>s.startsWith('ALTER')));});
test('foreign ownership prevents renaming',async()=>{const f=fixture([{name:'bb_spike',owner:'other'}]);await assert.rejects(migrateDatabaseNames(f.client),/proprietaire/);});
test('second rename failure requests rollback',async()=>{const f=fixture(['bb_spike','bb_spike_test'],[],true);await assert.rejects(migrateDatabaseNames(f.client),/rename failed/);assert.equal(f.calls.at(-1),'ROLLBACK');});
