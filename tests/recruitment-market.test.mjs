import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {marketStorage} from '../server/recruitment/storage.mjs';
import {createRecruitmentMarket} from '../server/recruitment/market.mjs';
import {validateMarketConfig} from '../server/recruitment/config.mjs';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'bb-rec-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const storage=marketStorage(root,'bb_test');
 let now=Date.UTC(2026,0,1),free=Array.from({length:40},(_,i)=>id(i+1));
 const repository={withRaceLock:async(race,fn)=>fn({freeIds:async()=>free})};
 const create=()=>createRecruitmentMarket({storage,repository,listRaceIds:async()=>['human','orc'],clock:()=>now,random:()=>0});
 return {root,storage,create,advance:hours=>{now+=hours*3600000;},setFree:ids=>{free=ids;}};
}
test('configuration defaults and invalid values',()=>{
 assert.deepEqual(validateMarketConfig({size:20,renewalHours:24,renewalPercent:25}),{size:20,renewalHours:24,renewalPercent:25});
 for(const value of [{size:0,renewalHours:24,renewalPercent:25},{size:20,renewalHours:0,renewalPercent:25},{size:20,renewalHours:24,renewalPercent:101}])assert.throws(()=>validateMarketConfig(value));
});
test('initial selection, shared state and restart',async t=>{
 const f=await fixture(t),first=await f.create().refresh('human'),second=await f.create().refresh('human');
 assert.equal(first.playerIds.length,20);assert.equal(new Set(first.playerIds).size,20);
 assert.deepEqual(second,first);assert.equal(first.revision,1);
});
test('separate race files and environment isolation',async t=>{
 const f=await fixture(t);await f.create().refresh('human');await f.create().refresh('orc');
 assert.equal((await f.storage.readRace('orc')).raceId,'orc');
 assert.equal(await marketStorage(f.root,'bb').readRace('human'),null);
 await assert.rejects(f.storage.readRace('../human'));
 await assert.rejects(f.create().refresh('unknown'));
});
test('partial renewal and single catch-up',async t=>{
 const f=await fixture(t),first=await f.create().refresh('human');
 f.advance(72);const next=await f.create().refresh('human');
 assert.equal(next.playerIds.length,20);
 assert.equal(next.playerIds.filter(x=>!first.playerIds.includes(x)).length,5);
 assert.equal(next.revision,2);
 assert.equal(Date.parse(next.nextRenewalAt)-Date.parse(next.lastRenewalAt),86400000);
 assert.deepEqual(await f.create().refresh('human'),next);
});
test('unavailable players removed and shortage reported',async t=>{
 const f=await fixture(t);await f.create().refresh('human');f.setFree([id(2),id(30)]);
 const next=await f.create().refresh('human');
 assert.deepEqual(next.playerIds,[id(2),id(30)]);assert.equal(next.shortage,18);
});
test('zero percent renewal preserves available offers',async t=>{
 const f=await fixture(t);await f.storage.writeConfig({size:20,renewalHours:24,renewalPercent:0});
 const first=await f.create().refresh('human');f.advance(24);
 assert.deepEqual((await f.create().refresh('human')).playerIds,first.playerIds);
});
test('corrupt market fails closed',async t=>{
 const f=await fixture(t);await mkdir(f.storage.directory,{recursive:true});
 await writeFile(join(f.storage.directory,'race-'+Buffer.from('human').toString('hex')+'.json'),'{');
 await assert.rejects(f.create().refresh('human'));
});
test('insufficient reserve does not remove valid offers',async t=>{
 const f=await fixture(t);f.setFree(Array.from({length:20},(_,i)=>id(i+1)));
 const first=await f.create().refresh('human');f.advance(24);
 assert.deepEqual((await f.create().refresh('human')).playerIds,first.playerIds);
});
