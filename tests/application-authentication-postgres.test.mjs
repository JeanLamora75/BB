import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createPool, connection } from '../server/persistence/postgres.mjs';
import { postgresAuthStore } from '../server/persistence/auth-store.mjs';
import { digest, token } from '../server/auth/security.mjs';

test('APP03 : garde de configuration DB, refus de bb/owner et de connexions distantes',()=>{
  for(const url of [
    'postgres://bb_game_test_app:fake@127.0.0.1/bb',
    'postgres://bb_owner:fake@127.0.0.1/bb_game_test',
    'postgres://bb_game_test_app:fake@remote.test/bb_game_test',
    'postgres://bb_game_test_app:fake@127.0.0.1/bb_game',
    'postgres://bb_game_test_app:fake@127.0.0.1/bb_game_test?user=bb_owner',
  ])assert.throws(()=>connection('test','runtime',url));
  assert.equal(connection('test','runtime','postgres://bb_game_test_app:fake@127.0.0.1/bb_game_test').identity.database,'bb_game_test');
});

test('APP03 : PostgreSQL réel, base de test dédiée exclusivement', {skip:!process.env.BB_AUTH_TEST_DATABASE_URL}, async()=>{
  const {pool}=await createPool('test','runtime',process.env.BB_AUTH_TEST_DATABASE_URL);
  const email='app03-'+randomUUID()+'@example.test';
  const other='app03-'+randomUUID()+'@example.test';
  const store=postgresAuthStore(pool);
  try {
    await store.register(email,'test-hash');await store.register(email,'duplicate');
    await store.register(other,'other-hash');
    const a=await store.findAccount(email),b=await store.findAccount(other);
    assert.equal(a.password_hash,'test-hash');assert.notEqual(a.id,b.id);
    const one=digest(token()),two=digest(token()),reset=digest(token());
    assert.equal(await store.createSession(a.id,'test-hash',one),true);
    assert.equal(await store.createSession(b.id,'other-hash',two),true);
    assert.equal((await store.session(one)).account_id,a.id);
    assert.equal((await store.session(one)).club_id,null);
    assert.equal(await store.createReset(a.id,reset),true);
    const results=await Promise.all([store.resetPassword(reset,'new-hash'),store.resetPassword(reset,'new-hash')]);
    assert.deepEqual(results.sort(),[false,true]);
    assert.equal(await store.session(one),null);assert.equal((await store.session(two)).account_id,b.id);
    assert.equal(await store.createSession(a.id,'test-hash',digest(token())),false);
    assert.equal((await store.findAccount(email)).password_hash,'new-hash');
    await pool.query("UPDATE bb_game.sessions SET created_at=now()-interval '2 hours',expires_at=now()-interval '1 hour' WHERE token_hash=$1",[two]);
    assert.equal(await store.session(two),null);
    const expired=digest(token());await store.createReset(b.id,expired);
    await pool.query("UPDATE bb_game.password_reset_tokens SET created_at=now()-interval '2 hours',expires_at=now()-interval '1 hour' WHERE token_hash=$1",[expired]);
    assert.equal(await store.resetPassword(expired,'unexpected'),false);
    await assert.rejects(pool.query("INSERT INTO bb_game.managers(id,account_id,name) VALUES ($1,$2,'test')",[randomUUID(),a.id]),e=>e.code==='42501');
  } finally {
    try {await pool.query('DELETE FROM bb_game.accounts WHERE email IN ($1,$2)',[email,other]);} finally {await pool.end();}
  }
});
