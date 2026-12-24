import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGenerationSnapshot,generatePlayerBatch} from '../../src/data-studio/services/player-generation.mjs';
import {experience,sportingValue} from '../../src/player-lifecycle/progression.mjs';
const snapshot=await loadGenerationSnapshot({query:async()=>({rows:[{id:'test-destination'}]})},'human');
const profile=snapshot.profiles[0];
const input={race:snapshot.race.id,position:profile.position,quantity:4,malePercent:50};
function options(seed=42,portraitConcurrency=1){return {random:()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},portrait:async()=>({config:null,diagnostic:'NOT_HOMOLOGATED'}),portraitConcurrency};}
test('legacy generation remains zero SPP with base profile and no contract',async()=>{
 const batch=await generatePlayerBatch(snapshot,input,options());
 assert.equal(batch.players.length,4);
 assert.deepEqual(batch.ratio,{male:2,female:2});
 for(const p of batch.players){
  for(const k of ['xp','reputation','matches_played','touchdowns','completions','interceptions','casualties','mvp_awards','knockouts','kills','catches','ejections','niggling_injuries'])assert.equal(p[k],0,k);
  for(const k of ['ma','st','ag','av'])assert.equal(p[k],profile[k]);
  assert.deepEqual(p.skills,profile.skills);
  assert.deepEqual(p.progression,{applied:[],pending:[]});
  assert.equal(p.value,profile.cost);assert.equal(p.salary,null);assert.equal(p.team_id,null);
  assert.equal(p.status,'active');assert.equal(p.morale,100);assert.ok(p.age>=20&&p.age<=25);
 }
});
test('fixed experienced rank is preserved in generated batch',async()=>{
 const batch=await generatePlayerBatch(snapshot,{...input,careerRank:'veteran'},options());
 for(const p of batch.players){
  assert.equal(experience(p.xp).rank,'veteran');
  assert.equal(p.progression.applied.length,2);
  assert.equal(p.progression.pending.length,0);
  assert.equal(p.value,sportingValue(profile,p.progression,snapshot.skills));
  assert.equal(p.salary,null);
 }
});
test('invalid rank rejected and snapshot unchanged',async()=>{
 const before=JSON.stringify(snapshot);
 await assert.rejects(generatePlayerBatch(snapshot,{...input,careerRank:'invalid'},options()),{code:'INVALID_CAREER_RANK'});
 await generatePlayerBatch(snapshot,{...input,careerRank:'random'},options());
 assert.equal(JSON.stringify(snapshot),before);
});
test('portrait concurrency preserves business draws and order',async()=>{
 const request={...input,careerRank:'random'};
 const a=await generatePlayerBatch(snapshot,request,options(42,1));
 const b=await generatePlayerBatch(snapshot,request,options(42,4));
 const business=batch=>batch.players.map(({id,...p})=>p);
 assert.deepEqual(business(a),business(b));
 assert.equal(a.portraitsPending,4);assert.equal(b.portraitsPending,4);
 assert.equal(a.referenceRevision,snapshot.revision);
});
