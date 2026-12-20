import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrainingRequest} from '../app/team/training-request.mjs';

function fixture(request){
 const values=new Map();
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 return {storage,service:createTrainingRequest({request,accountId:'test-account',storage})};
}
test('disabled training never sends a request',async()=>{
 const {service}=fixture(()=>assert.fail('unexpected request'));
 assert.deepEqual(await service.submit({enabled:false}),{status:'refused',reason:'training_disabled'});
 assert.equal(service.pending(),null);
});
test('pending command survives recreation of the client',()=>{
 const {storage}=fixture(()=>assert.fail('unexpected request'));
 const command={playerId:'player',eventCode:'event',commandId:'command'};
 storage.setItem('rb-training-pending:test-account',JSON.stringify(command));
 const service=createTrainingRequest({request:()=>{},accountId:'test-account',storage});
 assert.deepEqual(service.pending(),command);
});
test('pending command is isolated by account',()=>{
 const {storage}=fixture(()=>{});
 storage.setItem('rb-training-pending:test-account',JSON.stringify({playerId:'p',eventCode:'e',commandId:'c'}));
 assert.equal(createTrainingRequest({request:()=>{},accountId:'other',storage}).pending(),null);
});
test('malformed pending command fails closed',()=>{
 const {storage,service}=fixture(()=>{});
 storage.setItem('rb-training-pending:test-account','{}');
 assert.throws(()=>service.pending(),/Invalid pending command/);
});
test('missing account is rejected',()=>{
 assert.throws(()=>createTrainingRequest({request:()=>{},accountId:'',storage:{}}),/Authenticated account required/);
});

const args={enabled:true,playerId:'p',eventCode:'e',csrf:'token'};
const lockAdapter=()=>{let held=false;return {async request(key,options,callback){if(held)return callback(null);held=true;try{return await callback({name:key});}finally{held=false;}}};};
test('lost response preserves command and retries with the same identifier',async()=>{
 const {storage}=fixture(()=>{});let id,attempt=0;
 const service=createTrainingRequest({accountId:'test-account',storage,locks:lockAdapter(),request:async(path,init)=>{
  const current=init.body.get('commandId');
  if(++attempt===1){id=current;throw Error('network');}
  assert.equal(current,id);return {ok:true,json:async()=>({occurred:true})};
 }});
 assert.equal((await service.submit(args)).status,'unresolved');
 assert.equal(service.pending().commandId,id);
 assert.equal((await service.submit({...args,playerId:'other'})).status,'unresolved');
 assert.equal(attempt,1);
 assert.equal((await service.submit(args)).status,'settled');
 assert.equal(service.pending(),null);
});
test('definitive matching refusal clears pending command',async()=>{
 const {storage}=fixture(()=>{});
 const service=createTrainingRequest({accountId:'test-account',storage,locks:lockAdapter(),request:async(path,init)=>({ok:false,json:async()=>({commandId:init.body.get('commandId'),settled:false,definitive:true,error:'training_disabled'})})});
 assert.equal((await service.submit(args)).status,'refused');
 assert.equal(service.pending(),null);
});
test('two clients sharing a lock cannot submit simultaneously',async()=>{
 const {storage}=fixture(()=>{});const locks=lockAdapter();let release,started;
 const ready=new Promise(resolve=>{started=resolve;});
 const gate=new Promise(resolve=>{release=resolve;});
 const first=createTrainingRequest({accountId:'test-account',storage,locks,request:async()=>{started();await gate;return {ok:true,json:async()=>({occurred:true})};}});
 const second=createTrainingRequest({accountId:'test-account',storage,locks,request:()=>assert.fail('duplicate request')});
 const running=first.submit(args);await ready;
 try{assert.equal((await second.submit(args)).status,'busy');}finally{release();await running;}
});
test('missing browser lock support prevents submission',async()=>{
 const {storage}=fixture(()=>{});
 const service=createTrainingRequest({accountId:'test-account',storage,locks:null,request:()=>assert.fail('unexpected request')});
 assert.equal((await service.submit(args)).reason,'training_lock_unavailable');
});
