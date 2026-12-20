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
