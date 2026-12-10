import test from 'node:test';
import assert from 'node:assert/strict';
import {planPreparation,schemaState} from '../../scripts/data-studio/prepare-data-studio.mjs';
import {businessTables,tableNames} from '../../scripts/data-studio/schema-core.mjs';
function fake(names=['bb','bb_test'],roles=2,id='local'){return {query:async s=>({rows:s.includes('current_user')?[{role:'bb_owner',id}]:s.includes('pg_database')?names.map(name=>({name,owner:'bb_owner'})):Array.from({length:roles},()=>({rolname:'role'}))})};}
test('existing bases require no bootstrap',async()=>assert.deepEqual(await planPreparation(fake(),'local'),{bootstrap:false}));
test('missing base or role requests bootstrap',async()=>{assert.equal((await planPreparation(fake(['bb']),'local')).bootstrap,true);assert.equal((await planPreparation(fake(undefined,1),'local')).bootstrap,true);});
test('foreign cluster and legacy names refused',async()=>{await assert.rejects(planPreparation(fake(undefined,2,'other'),'local'));await assert.rejects(planPreparation(fake(['bb_spike']),'local'));});
test('schema distinguishes missing and forbidden qualification tables',()=>{assert.equal(schemaState('bb',businessTables),'ready');assert.equal(schemaState('bb_test',tableNames),'ready');assert.equal(schemaState('bb_test',businessTables),'missing');assert.equal(schemaState('bb',tableNames),'unexpected');});
