import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {marketStorage} from '../server/recruitment/storage.mjs';
import {createRecruitmentMarket} from '../server/recruitment/market.mjs';
import {createRecruitmentAdmin} from '../server/recruitment/admin.mjs';
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'bb-rec-admin-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const storage=marketStorage(root,'bb_test'),free=Array.from({length:50},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
 let now=Date.UTC(2026,0,1),calls=0,failRace=null;
 const repository={withRaceLock:async(race,fn)=>{if(race===failRace)throw Error('offline');return fn({freeIds:async()=>free,client:{query:async()=>({rows:[]})}});}};
 const create=()=>createRecruitmentMarket({storage,repository,listRaceIds:async()=>['human','orc'],clock:()=>now,random:()=>0,processReplacements:async(r,db,state)=>{calls++;return {state,pendingCount:0};}});
 const market=create(),admin=createRecruitmentAdmin({storage,repository,market,clock:()=>now});
 await market.refresh('human');await market.refresh('orc');
 return {storage,market,admin,create,now:()=>now,advance:h=>now+=h*3600000,calls:()=>calls,fail:r=>failRace=r};
}
test('diagnostics do not mutate market or generate',async t=>{
 const f=await fixture(t),before=await f.storage.readRace('human'),result=await f.admin.read();
 assert.equal(result.races[0].free,50);assert.equal(result.races[0].proposed,20);assert.equal(result.races[0].pending,0);
 assert.deepEqual(await f.storage.readRace('human'),before);assert.equal(f.calls(),0);
});
test('resize and period change without generation',async t=>{
 const f=await fixture(t);f.advance(2);
 const result=await f.admin.save({size:25,renewalHours:12,renewalPercent:40});
 assert.deepEqual(result.failures,[]);assert.equal(result.races[0].proposed,25);
 assert.equal(Date.parse(result.races[0].nextRenewalAt),f.now()+12*3600000);
 await f.admin.save({size:10,renewalHours:12,renewalPercent:50});
 const state=await f.storage.readRace('human');assert.equal(state.playerIds.length,10);
 assert.equal(Date.parse(state.nextRenewalAt),f.now()+12*3600000);assert.equal(f.calls(),0);
});
test('force renewal uses configured fraction without generation',async t=>{
 const f=await fixture(t),before=await f.storage.readRace('human');f.advance(1);
 const result=await f.admin.force('human'),after=await f.storage.readRace('human');
 assert.equal(result.deferred,false);assert.equal(after.playerIds.filter(id=>!before.playerIds.includes(id)).length,5);
 assert.equal(Date.parse(after.lastRenewalAt),f.now());assert.equal(f.calls(),0);
});
test('partial save recovers period on restart',async t=>{
 const f=await fixture(t);f.advance(2);f.fail('orc');
 const result=await f.admin.save({size:20,renewalHours:12,renewalPercent:25});
 assert.equal(result.failures[0].raceId,'orc');f.fail(null);f.advance(1);
 const recovered=await f.create().refresh('orc');
 assert.equal(Date.parse(recovered.nextRenewalAt),f.now()+11*3600000);
 assert.equal(recovered.playerIds.length,20);
});
test('invalid configuration leaves persisted values unchanged',async t=>{
 const f=await fixture(t),before=await f.storage.readConfig();
 await assert.rejects(f.admin.save({size:0,renewalHours:24,renewalPercent:25}));
 assert.deepEqual(await f.storage.readConfig(),before);
});
