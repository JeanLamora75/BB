import test from 'node:test';
import assert from 'node:assert/strict';
import {withTransaction} from '../../src/data-studio/transaction.mjs';
function fixture(failRollback=false){const calls=[];return {calls,pool:{connect:async()=>({query:async s=>{calls.push(s);if(failRollback&&s==='ROLLBACK')throw Error('rollback');},release:d=>calls.push('release:'+d)})}};}
test('commits on a single checked-out connection',async()=>{const f=fixture();assert.equal(await withTransaction(f.pool,async c=>{await c.query('work');return 42;}),42);assert.deepEqual(f.calls,['BEGIN','work','COMMIT','release:false']);});
test('rolls back failure and releases connection',async()=>{const f=fixture();await assert.rejects(withTransaction(f.pool,async()=>{throw Error('work');}),/work/);assert.deepEqual(f.calls,['BEGIN','ROLLBACK','release:false']);});
test('discards connection after failed rollback',async()=>{const f=fixture(true);await assert.rejects(withTransaction(f.pool,async()=>{throw Error('work');}),/work/);assert.equal(f.calls.at(-1),'release:true');});
