import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSharedReferences} from '../../scripts/shared-references.mjs';
import {experience,certifiedSpp,unlockProgression,legalChoices,applyImprovement,sportingValue,applyAutomaticImprovements,resolveNextRoll} from '../../src/player-lifecycle/progression.mjs';
const refs=await loadSharedReferences();
const profile=refs.player_profiles.profiles.find(p=>p.id==='human_lineman');
const skills=refs.skills.skills;
const player=(roll,xp=6)=>({...profile,skills:[...profile.skills],xp,progression:{applied:[],pending:[{level:1,roll}]}});
test('all seven thresholds and upper cap',()=>{
  for(const [xp,level] of [[0,0],[5,0],[6,1],[15,1],[16,2],[30,2],[31,3],[50,3],[51,4],[75,4],[76,5],[175,5],[176,6],[1000,6]])assert.equal(experience(xp).level,level);
});
test('certified SPP and unknown coverage',()=>{
  const stats={completedPasses:1,interceptions:1,casualtiesCredited:1,touchdowns:1,eligibleMvpAwards:1,kills:99};
  assert.equal(certifiedSpp(stats),13);
  assert.equal(certifiedSpp({...stats,interceptions:null}),null);
});
test('six persistent rolls without reroll',()=>{
  const p=unlockProgression(200,{applied:[],pending:[]},()=>0);
  assert.equal(p.pending.length,6);
  assert.deepEqual(unlockProgression(300,p,()=>{throw Error('reroll');}),p);
});
test('normal and double skill access and value',()=>{
  const p=player([2,3]);
  assert.ok(!legalChoices(p,profile,skills).some(c=>c.id==='Dodge'));
  const q=applyImprovement(p,profile,skills,1,{type:'skill',id:'Block'});
  assert.equal(q.value,70000);
  assert.throws(()=>applyImprovement(q,profile,skills,1,{type:'skill',id:'Block'}));
  const d=applyImprovement(player([2,2]),profile,skills,1,{type:'skill',id:'Dodge'});
  assert.equal(d.value,80000);
  assert.equal(applyImprovement(player([2,2]),profile,skills,1,{type:'skill',id:'Block'}).value,70000);
});
test('characteristic choices and costs',()=>{
  for(const [roll,id,cost] of [[[4,6],'ma',30000],[[5,5],'av',30000],[[5,6],'ag',40000],[[6,6],'st',50000]]){
    const p=applyImprovement(player(roll),profile,skills,1,{type:'stat',id});
    assert.equal(p[id],profile[id]+1);
    assert.equal(p.value,profile.cost+cost);
  }
});
test('maximum two increases, even with injury',()=>{
  let p={...player([6,6],31),progression:{applied:[],pending:[1,2,3].map(level=>({level,roll:[6,6]}))}};
  for(let level=1;level<=2;level++)p=applyImprovement(p,profile,skills,level,{type:'stat',id:'st'});
  p.st--;
  assert.ok(!legalChoices(p,profile,skills).some(c=>c.id==='st'));
  assert.equal(sportingValue(profile,p.progression,skills),150000);
});
test('automatic choices preserve blocked rolls',()=>{
  const p=player([2,3]);
  const q=applyAutomaticImprovements(p,profile,skills);
  assert.ok(q.skills.includes('Block'));
  const blocked={...p,skills:skills.filter(s=>s.category==='G').map(s=>s.id)};
  assert.ok(legalChoices(resolveNextRoll(blocked,profile,skills,()=>0),profile,skills).length);
});

test('valid roll is retained without RNG',()=>{
  const p=player([2,3]);
  assert.equal(resolveNextRoll(p,profile,skills,()=>{throw Error('reroll');}),p);
});
test('exhausted normal roll is replaced by a legal roll',()=>{
  const p={...player([2,3]),skills:skills.filter(s=>s.category==='G').map(s=>s.id)};
  const q=resolveNextRoll(p,profile,skills,()=>0);
  assert.notDeepEqual(q.progression.pending[0].roll,[2,3]);
  assert.ok(legalChoices(q,profile,skills).length);
});
test('fully exhausted profile consumes level without value increase',()=>{
  const capped={...profile,ma:10,st:10,ag:10,av:10};
  const p={...player([2,3]),ma:10,st:10,ag:10,av:10,value:profile.cost,skills:skills.map(s=>s.id)};
  const q=resolveNextRoll(p,capped,skills,()=>{throw Error('no valid roll');});
  assert.deepEqual(q.progression.applied,[{level:1,roll:null,choice:{type:'none'}}]);
  assert.equal(q.progression.pending.length,0);
  assert.equal(q.value,p.value);
  assert.equal(sportingValue(capped,q.progression,skills),p.value);
  assert.deepEqual(unlockProgression(q.xp,q.progression),q.progression);
});
