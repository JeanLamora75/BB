import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createTrainingTransaction} from '../../server/club/training-transaction.mjs';
const command={accountId:'a',playerId:'p',eventCode:'training_st',commandId:'00000000-0000-4000-8000-000000000001'};
const hash=createHash('sha256').update(JSON.stringify(['training','p','training_st'])).digest('hex');
function fixture({receipt=null,failRecord=false,active=[]}={}){
 const calls=[];
 const client={async query(sql){calls.push(sql);
  if(sql.includes('read_command_receipt'))return {rows:[{receipt}]};
  if(sql.includes('clock_timestamp'))return {rows:[{now:'2026-01-01T12:00:00Z'}]};
  if(sql.includes('record_command_receipt')&&failRecord)throw Error('receipt failure');
  return {rows:[]};
 },release(){calls.push('release');}};
 const pool={async connect(){return client;}};
 const repository={async lockClub(){calls.push('club');return {id:'c'};},async lockPlayer(){calls.push('player');return {id:'p',club_id:'c',status:'active',active_effects:active};}};
 return {calls,run:createTrainingTransaction(pool,repository)};
}
test('new command records receipt before commit',async()=>{
 const {calls,run}=fixture();
 assert.deepEqual(await run(command,async()=>{calls.push('settle');return {ok:true};}),{ok:true});
 assert.ok(calls.indexOf('club')<calls.indexOf('player'));
 assert.ok(calls.indexOf('settle')<calls.findIndex(x=>x.includes('record_command_receipt')));
 assert.deepEqual(calls.slice(-2),['COMMIT','release']);
});
test('replay returns receipt before player eligibility',async()=>{
 const {calls,run}=fixture({receipt:{request_hash:hash,result:{face:4}}});
 assert.deepEqual(await run(command,async()=>{throw Error('must not settle');}),{face:4});
 assert.equal(calls.includes('player'),false);
});
test('different payload with same key rolls back',async()=>{
 const {calls,run}=fixture({receipt:{request_hash:hash,result:{face:4}}});
 await assert.rejects(run({...command,eventCode:'training_ma'},async()=>{}),{status:409});
 assert.deepEqual(calls.slice(-2),['ROLLBACK','release']);
});
test('receipt failure rolls back settlement transaction',async()=>{
 const {calls,run}=fixture({failRecord:true});
 await assert.rejects(run(command,async()=>({ok:true})),/receipt failure/);
 assert.equal(calls.includes('COMMIT'),false);
 assert.deepEqual(calls.slice(-2),['ROLLBACK','release']);
});
test('active training bonus prevents settlement',async()=>{
 const {calls,run}=fixture({active:[{origin:'training',target:'character',type:'stat_delta',metric:'st',delta:1,modality:'matches'}]});
 await assert.rejects(run(command,async()=>{throw Error('must not settle');}),{code:'active_training_bonus'});
 assert.deepEqual(calls.slice(-2),['ROLLBACK','release']);
});
