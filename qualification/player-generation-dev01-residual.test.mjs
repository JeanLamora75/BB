import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSharedReferences} from '../scripts/shared-references.mjs';
import {generatePlayerBatch,loadGenerationSnapshot,drawMorphology} from '../src/data-studio/services/player-generation.mjs';

const db={query:async(sql)=>{assert.equal(sql,'SELECT id FROM public.destinations ORDER BY id');return {rows:[{id:'a'}]};}};
const portrait=async()=>({config:null,diagnostic:'NOT_HOMOLOGATED'});

test('P01 forced homonyms retain distinct UUIDs',async()=>{
 const snapshot=await loadGenerationSnapshot(db,'human');
 const batch=await generatePlayerBatch(snapshot,{race:'human',position:'lineman',quantity:2,malePercent:100},{random:()=>0,portrait});
 assert.equal(batch.players.length,2);
 const [a,b]=batch.players;
 assert.equal(a.first_name,snapshot.names.firstNames.male[0]);
 assert.equal(a.last_name,snapshot.names.lastNames[0]);
 assert.equal(a.first_name,b.first_name);
 assert.equal(a.last_name,b.last_name);
 assert.notEqual(a.id,b.id);
 for(const player of [a,b])assert.match(player.id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test('P02 both interpolation segments, variation endpoints and clamping',()=>{
 const m={height_cm:{min:160,mean:180,max:200},weight_kg:{min:60,mean:100,max:160}};
 const draw=(m,u,v)=>{const values=[u,v];const result=drawMorphology(m,()=>values.shift());assert.equal(values.length,0);return result;};
 // At 170 cm the interpolated weight is 80 kg; at 190 cm it is 130 kg.
 for(const [u,h,weights] of [[.125,170,[72,80,88]],[.875,190,[117,130,143]]]){
  for(const [i,v] of [0,.5,1-Number.EPSILON].entries())
   assert.deepEqual(draw(m,u,v),{height_cm:h,weight_kg:weights[i]});
 }
 assert.deepEqual(draw(m,0,0),{height_cm:160,weight_kg:60});
 assert.deepEqual(draw(m,1-Number.EPSILON,1-Number.EPSILON),{height_cm:200,weight_kg:160});
 // Mode coinciding with either endpoint must not divide by zero.
 const low={...m,height_cm:{min:160,mean:160,max:200}};
 assert.deepEqual(draw(low,0,.5),{height_cm:160,weight_kg:100});
 assert.deepEqual(draw(low,.75,.5),{height_cm:180,weight_kg:130});
 const high={...m,height_cm:{min:160,mean:200,max:200}};
 assert.deepEqual(draw(high,.25,.5),{height_cm:180,weight_kg:80});
 assert.deepEqual(draw(high,1-Number.EPSILON,.5),{height_cm:200,weight_kg:100});
 const fixed={...m,height_cm:{min:180,mean:180,max:180}};
 assert.deepEqual(draw(fixed,.25,0),{height_cm:180,weight_kg:90});
 assert.deepEqual(draw(fixed,.75,1-Number.EPSILON),{height_cm:180,weight_kg:110});
});

test('P03 residual sports profiles and exact identity mapping',async()=>{
 const refs=await loadSharedReferences();
 const profiles=refs.player_profiles.profiles;
 assert.equal(profiles.length,12);
 const missing=new Set(['human_thrower','human_catcher','human_blitzer']);
 const snapshots=new Map();
 for(const race of ['human','orc','elf'])snapshots.set(race,await loadGenerationSnapshot(db,race));
 let supplemental=0,identities=0;
 for(const profile of profiles){
  const batch=await generatePlayerBatch(snapshots.get(profile.race),{race:profile.race,position:profile.position,quantity:2,malePercent:50},{random:()=>.5,portrait});
  assert.equal(batch.players.length,2);
  for(const player of batch.players){
   assert.deepEqual([player.race_id,player.position_id,player.profile_id],[profile.race,profile.position,profile.id]);
   if(missing.has(profile.id))assert.deepEqual([player.ma,player.st,player.ag,player.av,player.value,player.skills],[profile.ma,profile.st,profile.ag,profile.av,profile.cost,profile.skills]);
  }
  identities++;
  if(missing.has(profile.id))supplemental++;
 }
 assert.equal(identities,12);assert.equal(supplemental,3);
});
