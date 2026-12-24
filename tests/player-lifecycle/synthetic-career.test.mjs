import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadSharedReferences} from '../../scripts/shared-references.mjs';
import {generateSyntheticCareer} from '../../src/player-lifecycle/synthetic-career.mjs';
import {experience,ranks,sportingValue} from '../../src/player-lifecycle/progression.mjs';
import {validateCareerConfig,createCareerConfigStore} from '../../src/data-studio/services/player-career-config.mjs';
const refs=await loadSharedReferences();
const config=JSON.parse(await readFile(new URL('../../data/references/player_career.json',import.meta.url),'utf8'));
const skills=refs.skills.skills;
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
test('current career configuration is valid',()=>assert.doesNotThrow(()=>validateCareerConfig(config)));
test('all profiles and ranks produce coherent careers',()=>{
 for(const profile of refs.player_profiles.profiles)for(const [i,rank] of ranks.entries())for(let seed=1;seed<=5;seed++){
  const p=generateSyntheticCareer(profile,skills,config,{rank,rng:seeded(seed)});
  const l=config.levels[i];
  assert.equal(experience(p.xp).rank,rank);
  assert.equal(p.xp,p.completions+2*p.interceptions+2*p.casualties+3*p.touchdowns+5*p.mvp_awards);
  assert.ok(p.matches_played>=l.matches.min&&p.matches_played<=l.matches.max);
  assert.ok(p.mvp_awards<=p.matches_played&&p.kills<=p.casualties);
  for(const key of ['catches','knockouts','ejections'])assert.ok(p[key]>=0&&p[key]<=p.matches_played);
  assert.equal(p.progression.applied.length,i);
  assert.equal(p.progression.pending.length,0);
  assert.equal(p.value,sportingValue(profile,p.progression,skills));
  assert.ok(p.age>=l.age.min&&p.age<=l.age.max);
  assert.equal(p.reputation,Math.min(100,Object.entries(config.reputation).reduce((s,[k,w])=>s+p[k]*w,0)));
  assert.ok([0,1].includes(p.niggling_injuries));
 }
});
test('zero matches means no sporting history',()=>{
 const p=generateSyntheticCareer(refs.player_profiles.profiles[0],skills,config,{rank:'beginner',rng:()=>0});
 for(const key of ['matches_played','xp','completions','interceptions','casualties','touchdowns','mvp_awards','knockouts','kills','catches','ejections','reputation','niggling_injuries'])assert.equal(p[key],0,key);
});
test('same seed reproduces career',()=>{
 const profile=refs.player_profiles.profiles[0];
 assert.deepEqual(generateSyntheticCareer(profile,skills,config,{rng:seeded(42)}),generateSyntheticCareer(profile,skills,config,{rng:seeded(42)}));
});
test('invalid configuration rejected',()=>{
 for(const mutate of [c=>c.levels[0].weight++,c=>c.levels[0].age.max=35,c=>c.levels[1].matches.min=0,c=>c.levels[2].sequelaPercent=101,c=>c.eventWeights.lineman[0]++,c=>c.reputation.touchdowns=-1]){
  const c=structuredClone(config);mutate(c);assert.throws(()=>validateCareerConfig(c));
 }
});
test('configuration save is revision protected and non destructive',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'bb-career-'));
 try{
  await mkdir(join(dir,'data','references'),{recursive:true});
  await writeFile(join(dir,'data','references','player_career.json'),JSON.stringify(config));
  const store=createCareerConfigStore(pathToFileURL(dir+sep));
  const initial=await store.list();
  const next=structuredClone(initial.config);next.reputation.touchdowns=3;
  const saved=await store.save(next,initial.revision);
  assert.notEqual(saved.revision,initial.revision);
  await assert.rejects(store.save(initial.config,initial.revision),{status:409});
  assert.deepEqual(await store.list(),saved);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('secondary rates are configurable without changing SPP',()=>{
 const c=structuredClone(config);for(const k of Object.keys(c.secondary))c.secondary[k]=0;
 const profile=refs.player_profiles.profiles[0];
 const p=generateSyntheticCareer(profile,skills,c,{rank:'legend',rng:seeded(42)});
 for(const k of ['catches','knockouts','kills','ejections'])assert.equal(p[k],0);
 assert.equal(p.xp,p.completions+2*p.interceptions+2*p.casualties+3*p.touchdowns+5*p.mvp_awards);
 c.secondary.killPercent=101;assert.throws(()=>validateCareerConfig(c));
});
