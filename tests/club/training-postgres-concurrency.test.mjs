import test from 'node:test';
import assert from 'node:assert/strict';
import {createPool,transaction} from '../../server/persistence/postgres.mjs';

const url=process.env.BB_TRAINING_TEST_DATABASE_URL;
test('PostgreSQL transaction lock serializes two connections and releases on rollback',{skip:!url,timeout:30000},async()=>{
 const {pool}=await createPool('test','runtime',url);
 const first=await pool.connect();
 try{
  await first.query('BEGIN');
  // Transaction-scoped advisory lock: no persistent data or schema changes.
  await first.query('SELECT pg_advisory_xact_lock(60406,7)');
  const second=await pool.connect();
  try{
   await second.query('BEGIN');
   const blocked=await second.query('SELECT pg_try_advisory_xact_lock(60406,7) AS acquired');
   assert.equal(blocked.rows[0].acquired,false);
   await first.query('ROLLBACK');
   const released=await second.query('SELECT pg_try_advisory_xact_lock(60406,7) AS acquired');
   assert.equal(released.rows[0].acquired,true);
  }finally{try{await second.query('ROLLBACK');}finally{second.release();}}
  await assert.rejects(transaction(pool,async client=>{
   await client.query('SELECT pg_advisory_xact_lock(60406,7)');
   throw Error('intentional rollback');
  }),/intentional rollback/);
  await transaction(pool,async client=>{
   const r=await client.query('SELECT pg_try_advisory_xact_lock(60406,7) AS acquired');
   assert.equal(r.rows[0].acquired,true);
  });
 }finally{try{await first.query('ROLLBACK');}finally{first.release();await pool.end();}}
});
