import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionOptions, createDatabase } from '../../src/data-studio/database.mjs';
import { bootstrap } from '../../scripts/data-studio/bootstrap-core.mjs';
const secrets = { bb_owner: 'a'.repeat(64), bb_app: 'b'.repeat(64), bb_test: 'c'.repeat(64) };
test('fixed local targets and separate roles', () => {
  const a=connectionOptions('app',secrets), b=connectionOptions('test',secrets);
  assert.equal(a.host,'127.0.0.1'); assert.equal(a.port,55433);
  assert.equal(a.database,'bb'); assert.equal(b.database,'bb_test');
  assert.notEqual(a.user,b.user); assert.notEqual(a.password,b.password);
  assert.throws(()=>connectionOptions('foreign',secrets)); assert.throws(()=>connectionOptions('app',{}));
});
test('pool uses only application role and closes', async () => {
  let closed=false;
  class Pool { constructor(o){assert.equal(o.user,'bb_app');} on(){} async query(sql,values){return sql.startsWith('SELECT current_user')?{rows:[{role:'bb_app',database:'bb',foreign_access:false}]}:{sql,values};} async end(){closed=true;} }
  const db=await createDatabase('app',{secrets,Pool});
  assert.deepEqual(await db.check(),{role:'bb_app',database:'bb'});
  assert.deepEqual(await db.query('SELECT $1',[42]),{sql:'SELECT $1',values:[42]}); await db.close(); assert.ok(closed);
  await assert.rejects(createDatabase('owner',{secrets,Pool}));
});
test('pool rejects mismatched identity', async () => {
  class Pool {on(){} async query(){return {rows:[{role:'bb_owner',database:'postgres'}]};} async end(){} }
  const db=await createDatabase('test',{secrets,Pool}); await assert.rejects(db.check(),/identite/); await db.close();
});
test('bootstrap creates fixed roles and databases without drop or reset', async () => {
  const calls=[]; await bootstrap({query:async(sql,values)=>{calls.push([sql,values]);return {rows:[]};}},secrets);
  assert.equal(calls.filter(([s])=>s.startsWith('CREATE ROLE')).length,1);
  assert.equal(calls.filter(([s])=>s.startsWith('CREATE DATABASE')).length,1);
  assert.ok(calls.every(([s])=>!/(DROP|TRUNCATE|ALTER ROLE)/.test(s)));
  assert.match(calls.at(-1)[0],/unlock/);
});
test('bootstrap reuses existing restricted roles and databases', async () => {
  const calls=[]; await bootstrap({query:async(sql)=>{calls.push(sql);return {rows:sql.includes('FROM pg_roles')?[{rolcanlogin:true}]:sql.includes('pg_database')&&!sql.includes('datname AS name')?[{owner:'bb_owner'}]:[]};}},secrets);
  assert.ok(calls.every(s=>!s.startsWith('CREATE')));
});
test('bootstrap refuses privileged existing role and releases lock', async () => {
  const calls=[]; await assert.rejects(bootstrap({query:async(sql)=>{calls.push(sql);return {rows:sql.includes('FROM pg_roles')?[{rolcanlogin:true,rolsuper:true}]:[]};}},secrets),/incompatible/);
  assert.match(calls.at(-1),/unlock/);
});
test('bootstrap rejects invalid password before SQL', async () => {
  await assert.rejects(bootstrap({query:()=>assert.fail('SQL must not run')},{...secrets,bb_app:"'"}),/invalides/);
});

test('pool rejects unexpected cross-database access', async () => {
  class Pool {on(){} async query(){return {rows:[{role:'bb_app',database:'bb',foreign_access:true}]};} async end(){} }
  const db=await createDatabase('app',{secrets,Pool}); await assert.rejects(db.check(),/identite/); await db.close();
});
test('bootstrap refuses existing unexpected role membership', async () => {
  await assert.rejects(bootstrap({query:async(sql)=>({rows:sql.includes('pg_auth_members')?[{member:1}]:sql.includes('FROM pg_roles')?[{rolcanlogin:true}]:[]})},secrets),/appartenances/);
});

test('bootstrap rejects incompatible database owner', async()=>{
  const calls=[];
  await assert.rejects(bootstrap({query:async(sql)=>{calls.push(sql);return {rows:sql.includes('FROM pg_roles')?[{rolcanlogin:true}]:sql.includes('FROM pg_database')?[{owner:'foreign'}]:[]};}},secrets),/proprietaire incompatible/);
  assert.ok(calls.every(s=>!s.startsWith('CREATE')&&!s.startsWith('ALTER DATABASE')));
});
