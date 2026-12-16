import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadSharedReferences} from '../scripts/shared-references.mjs';
import {generatePlayerBatch,loadGenerationSnapshot,drawMorphology,planRatio,refreshGeneratedPortrait} from '../src/data-studio/services/player-generation.mjs';

const db={query:async(sql)=>{assert.match(sql,/^SELECT id FROM public\.destinations ORDER BY id$/);return {rows:[{id:'a'},{id:'b'},{id:'c'}]};}};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const input={race:'human',position:'lineman',quantity:1000,malePercent:60};
const unavailable=async()=>({config:null,diagnostic:'NOT_HOMOLOGATED'});
const snapshot=await loadGenerationSnapshot(db,'human');
test('ratio exact, validation and boundaries',()=>{
 assert.deepEqual(planRatio(7,50),{male:4,female:3,requiresConfirmation:true});
 assert.throws(()=>planRatio(0,50));assert.throws(()=>planRatio(1001,50));assert.throws(()=>planRatio(1.5,50));assert.throws(()=>planRatio(1,101));
 assert.throws(()=>planRatio(1,NaN));assert.deepEqual(planRatio(1,0),{male:0,female:1,requiresConfirmation:false});
 assert.deepEqual(planRatio(2,100),{male:2,female:0,requiresConfirmation:false});
});
test('native references, exact ratio, identities, SQL shape and profile',async()=>{
 const batch=await generatePlayerBatch(snapshot,input,{random:rng(42),portrait:unavailable});
 assert.equal(batch.players.length,1000);assert.equal(batch.players.filter(p=>p.gender==='male').length,600);
 assert.equal(new Set(batch.players.map(p=>p.id)).size,1000);
 assert.equal(batch.portraitsPending,1000);assert.equal(batch.referenceRevision,snapshot.revision);
 const sql=await readFile(new URL('../data/schema/players-v1.sql',import.meta.url),'utf8');
 const fields=sql.split('CREATE TABLE public.players (')[1].split('  CONSTRAINT')[0].split('\n').map(l=>l.match(/^  ([a-z_]+) /)?.[1]).filter(Boolean);
 assert.equal(fields.length,44);
 for(const p of batch.players){
  assert.deepEqual(Object.keys(p).sort(),fields.filter(k=>!['created_at','updated_at'].includes(k)).sort());
  assert.ok(snapshot.names.firstNames[p.gender].includes(p.first_name));assert.ok(snapshot.names.lastNames.includes(p.last_name));assert.ok(snapshot.destinations.includes(p.birthplace_id));
  assert.ok(p.age>=20&&p.age<=25&&Number.isInteger(p.age));const m=snapshot.race.morphology[p.gender];assert.ok(p.height_cm>=m.height_cm.min&&p.height_cm<=m.height_cm.max);assert.ok(p.weight_kg>=m.weight_kg.min&&p.weight_kg<=m.weight_kg.max);
  assert.deepEqual([p.ma,p.st,p.ag,p.av,p.value,p.skills],[6,3,3,8,50000,[]]);assert.equal(p.profile_id,'human_lineman');
  assert.equal(p.morale,100);assert.equal(p.status,'active');assert.equal(p.player_type,'regular');assert.equal(p.is_captain,false);
  for(const k of ['team_id','nickname','salary','injury_code','injury_until','portrait_path','portrait_config'])assert.equal(p[k],null);
  for(const k of ['xp','reputation','fatigue','niggling_injuries','matches_played','touchdowns','completions','interceptions','casualties','mvp_awards','knockouts','kills','catches','ejections'])assert.equal(p[k],0);
 }
 assert.ok(batch.players.slice(0,100).some(p=>p.gender==='female'));
 assert.equal(Object.isFrozen(batch.players[0]),true);
 for(const race of ['orc','elf']){
  const s=await loadGenerationSnapshot(db,race);
  for(const profile of s.profiles){
   const b=await generatePlayerBatch(s,{race,position:profile.position,quantity:2,malePercent:50},{random:rng(42),portrait:unavailable});
   for(const p of b.players)assert.deepEqual([p.ma,p.st,p.ag,p.av,p.value,p.skills],[profile.ma,profile.st,profile.ag,profile.av,profile.cost,profile.skills]);
  }
 }
});
test('distribution reproducible, interpolation and degenerate bounds',async()=>{
 const batch=await generatePlayerBatch(snapshot,input,{random:rng(7),portrait:unavailable});
 const age=Array(6).fill(0),places={a:0,b:0,c:0};for(const p of batch.players){age[p.age-20]++;places[p.birthplace_id]++;}
 assert.ok(age.every(n=>n>110&&n<220));assert.ok(Object.values(places).every(n=>n>260&&n<410));
 const m={height_cm:{min:160,mean:180,max:200},weight_kg:{min:60,mean:80,max:100}};
 const random=rng(123);let central=0,avg=0;
 for(let i=0;i<20000;i++){const p=drawMorphology(m,random);if(p.height_cm>=170&&p.height_cm<=190)central++;avg+=p.height_cm;}
 assert.ok(central/20000>.73&&central/20000<.79);assert.ok(Math.abs(avg/20000-180)<.3);
 const draws=[.5,.999999];assert.deepEqual(drawMorphology(m,()=>draws.shift()),{height_cm:180,weight_kg:88});
 assert.deepEqual(drawMorphology({height_cm:{min:180,mean:180,max:180},weight_kg:{min:80,mean:80,max:80}},()=>0),{height_cm:180,weight_kg:80});
});
test('non-graphic invalid data and ratio confirmation fail closed',async()=>{
 await assert.rejects(generatePlayerBatch(snapshot,{...input,quantity:7,malePercent:50},{portrait:unavailable}),/RATIO_CONFIRMATION_REQUIRED/);
 const b=await generatePlayerBatch(snapshot,{...input,quantity:7,malePercent:50,confirmedMale:4},{portrait:unavailable});assert.equal(b.players.filter(p=>p.gender==='male').length,4);
 await assert.rejects(generatePlayerBatch(snapshot,{...input,position:'unknown'},{portrait:unavailable}),/PROFILE_UNAVAILABLE/);
 const dwarf=await loadGenerationSnapshot(db,'dwarf');await assert.rejects(generatePlayerBatch(dwarf,{...input,race:'dwarf'},{portrait:unavailable}),/PROFILE_UNAVAILABLE/);
 await assert.rejects(loadGenerationSnapshot({query:async()=>({rows:[]})},'human'),/INVALID_DESTINATIONS/);
 await assert.rejects(generatePlayerBatch(snapshot,{...input,mode:'qualification'},{portrait:unavailable}),/INVALID_REQUEST/);
});
test('native production portrait restrictions and deferred patch',async()=>{
 const b=await generatePlayerBatch(snapshot,{...input,quantity:2,malePercent:50},{random:rng(1)});
 assert.equal(b.portraitsPending,2);
 assert.deepEqual(new Set(b.diagnostics.map(d=>d.code)),new Set(['NOT_HOMOLOGATED','CATALOGUE_UNAVAILABLE']));
 const p=b.players[0],before=structuredClone(p);
 const patch=await refreshGeneratedPortrait(p);
 assert.equal(patch.config,null);assert.deepEqual(p,before);
 const failure=await generatePlayerBatch(snapshot,{...input,quantity:1,malePercent:100},{portrait:async()=>{throw Error('failure')}});
 assert.equal(failure.players[0].portrait_config,null);assert.equal(failure.diagnostics[0].code,'PORTRAIT_GENERATOR_UNAVAILABLE');
});
