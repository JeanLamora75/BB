import test from 'node:test';
import assert from 'node:assert/strict';
import {createHallOfFameService} from '../../server/club/hall-of-fame.mjs';
function fixture(rows=[]){const calls=[];return {calls,service:createHallOfFameService({async query(sql,args){calls.push({sql,args});return {rows};}})};}
test('default hall lists retired players only and strips count metadata',async()=>{
 const {service,calls}=fixture([{id:'p',total:'1'}]);
 assert.deepEqual(await service.list(),{total:1,limit:50,offset:0,players:[{id:'p'}]});
 assert.deepEqual(calls[0].args,['retired',50,0]);
 assert.match(calls[0].sql,/WHERE status=\$1/);
});
test('filters are parameterized and rank uses shared thresholds',async()=>{
 const {service,calls}=fixture();
 await service.list({status:'dead',race:'orc',position:'blitzer',rank:'veteran',reputationMin:20,reputationMax:80,name:"O'Neil",limit:10});
 assert.deepEqual(calls[0].args,['dead','orc','blitzer',16,31,20,80,"O'Neil",10,0]);
 assert.ok(!calls[0].sql.includes("O'Neil"));
});
test('invalid filters are rejected before database access',async()=>{
 const {service,calls}=fixture();
 for(const filters of [{status:'active'},{rank:'invalid'},{limit:101},{offset:-1},{reputationMin:80,reputationMax:20}])await assert.rejects(service.list(filters));
 assert.equal(calls.length,0);
});
test('individual record is restricted to ended careers',async()=>{
 const {service,calls}=fixture([{id:'p'}]);
 assert.deepEqual(await service.get('12345678-1234-1234-1234-123456789abc'),{id:'p'});
 assert.match(calls[0].sql,/status IN \('retired','dead'\)/);
 await assert.rejects(service.get('invalid'));
});
test('empty result returns no player',async()=>{
 const {service}=fixture();
 assert.equal(await service.get('12345678-1234-1234-1234-123456789abc'),null);
 assert.deepEqual(await service.list({status:'dead'}),{total:0,limit:50,offset:0,players:[]});
});
