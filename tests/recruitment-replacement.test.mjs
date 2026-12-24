import test from 'node:test';
import assert from 'node:assert/strict';
import {createReplacementProcessor} from '../server/recruitment/replacement.mjs';
import {createRecruitmentMarket} from '../server/recruitment/market.mjs';

const club='10000000-0000-4000-8000-000000000001',command='10000000-0000-4000-8000-000000000002',player='10000000-0000-4000-8000-000000000003',generation='10000000-0000-4000-8000-000000000004',old='10000000-0000-4000-8000-000000000005';
const key=club+':'+command;
function fixture(){
 let state={raceId:'human',playerIds:[old],revision:1,lastRenewalAt:'2026-01-01T00:00:00Z',nextRenewalAt:'2026-01-02T00:00:00Z'};
 const free=new Set(),counts={preview:0,insert:0,restore:0},errors=[];
 let committed=false,failConfirm=false,failCompletedWrite=false;
 const batch={id:generation,race:'human',players:[{id:player,race_id:'human',team_id:null}]},receipt={id:generation,ids:[player]};
 const storage={readRace:async()=>structuredClone(state),readConfig:async()=>({size:1,renewalHours:24,renewalPercent:25}),writeRace:async(r,s)=>{if(failCompletedWrite&&s.replacements?.[key]?.status==='completed')throw Error('disk');state=structuredClone(s);}};
 const db={client:{query:async()=>({rows:[{club_id:club,command_id:command}]})},freeIds:async()=>[...free]};
 const process=createReplacementProcessor({storage,compatiblePositions:async()=>['lineman'],random:()=>0,onError:e=>errors.push(e),createSession:async()=>{
  const session=async (action,input)=>{if(action==='preview'){assert.equal(input.careerRank,'random');assert.equal(input.race,'human');assert.equal(input.quantity,1);counts.preview++;return {batch,receipt};}
   if(failConfirm)throw Error('interrupted');
   if(!committed){committed=true;counts.insert++;free.add(player);}
   return {id:generation,quantity:1,ids:[player]};};
  return Object.assign(session,{exportDraft:()=>({batch,receipt}),restoreDraft:()=>{counts.restore++;},close:()=>{}});
 }});
 return {storage,db,free,counts,errors,process,run:async()=>process('human',db,await storage.readRace()),failConfirm:v=>{failConfirm=v;},failCompletedWrite:v=>{failCompletedWrite=v;}};
}
test('replacement completes once and replay does not regenerate',async()=>{
 const f=fixture();const first=await f.run();assert.deepEqual(first.state.playerIds,[player]);assert.equal(first.pendingCount,0);assert.equal(first.state.replacements[key].status,'completed');
 await f.run();assert.equal(f.counts.preview,1);assert.equal(f.counts.insert,1);
});
test('prepared draft survives interrupted confirmation',async()=>{
 const f=fixture();f.failConfirm(true);const first=await f.run();assert.equal(first.pendingCount,1);assert.equal(first.state.replacements[key].status,'prepared');
 f.failConfirm(false);await f.run();assert.equal(f.counts.preview,1);assert.equal(f.counts.restore,1);assert.equal(f.counts.insert,1);
});
test('committed generation survives failed final JSON write',async()=>{
 const f=fixture();f.failCompletedWrite(true);assert.equal((await f.run()).pendingCount,1);assert.equal(f.counts.insert,1);
 f.failCompletedWrite(false);const final=await f.run();assert.equal(final.pendingCount,0);assert.equal(f.counts.insert,1);assert.deepEqual(final.state.playerIds,[player]);
});
test('completed replacement is not reintroduced after removal',async()=>{
 const f=fixture();await f.run();const state=await f.storage.readRace();await f.storage.writeRace('human',{...state,playerIds:[]});assert.deepEqual((await f.run()).state.playerIds,[]);
});
test('pending obligation reserves capacity against ordinary refill',async()=>{
 const f=fixture();f.failConfirm(true);f.free.add('10000000-0000-4000-8000-000000000006');
 const market=createRecruitmentMarket({storage:f.storage,repository:{withRaceLock:async(r,fn)=>fn(f.db)},listRaceIds:async()=>['human'],processReplacements:f.process,clock:()=>Date.parse('2026-01-03T00:00:00Z')});
 const state=await market.refresh('human');assert.deepEqual(state.playerIds,[]);assert.equal(state.shortage,1);
});
