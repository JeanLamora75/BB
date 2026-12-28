import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadSharedReferences,validateSharedReferences,renderEngineReferences,checkInitialTranslations} from '../scripts/shared-references.mjs';
import {SKILLS,TEAMS} from '../dist/index.js';
const data=await loadSharedReferences();
test('validated shared references and deterministic generated engine',async()=>{
 assert.deepEqual(Object.values(data).map(c=>Object.values(c).find(Array.isArray).length),[4,9,11,16,24]);
 assert.deepEqual(SKILLS,{Block:0,Dodge:1,SureHands:2,Pass:3,Catch:4,Sprint:5,Leap:6,Tackle:7,ThickSkull:8,Dauntless:9,Frenzy:10});
 assert.equal(await readFile(new URL('../src/shared-references.generated.ts',import.meta.url),'utf8'),renderEngineReferences(data));
 await checkInitialTranslations(data);
});
test('reject duplicates, collisions, unknown links and invalid engine ids',()=>{
 for(const change of [d=>d.races.races.push({id:'human'}),d=>d.positions.positions.push({id:'black_orc'}),d=>d.skills.skills[1].engineId=0,d=>d.skills.skills[1].engineId=64,d=>d.player_profiles.profiles[0].race='unknown',d=>d.player_profiles.profiles[0].skills=['unknown'],d=>d.player_profiles.profiles[1].skills=['Pass','Pass']]){
  const copy=structuredClone(data);change(copy);assert.throws(()=>validateSharedReferences(copy));
 }
});
test('historical teams and player profiles are unchanged',()=>{
 const expected=[["human_lineman",{"race":"human","position":"lineman","ma":6,"st":3,"ag":3,"av":8,"cost":50000,"skills":[]}],["human_thrower",{"race":"human","position":"thrower","ma":6,"st":3,"ag":3,"av":8,"cost":70000,"skills":["SureHands","Pass"]}],["human_catcher",{"race":"human","position":"catcher","ma":8,"st":2,"ag":3,"av":7,"cost":70000,"skills":["Catch","Dodge"]}],["human_blitzer",{"race":"human","position":"blitzer","ma":7,"st":3,"ag":3,"av":8,"cost":90000,"skills":["Block"]}],["orc_lineman",{"race":"orc","position":"lineman","ma":5,"st":3,"ag":3,"av":9,"cost":50000,"skills":[]}],["orc_thrower",{"race":"orc","position":"thrower","ma":5,"st":3,"ag":3,"av":8,"cost":70000,"skills":["SureHands","Pass"]}],["orc_black_orc",{"race":"orc","position":"black-orc","ma":4,"st":4,"ag":2,"av":9,"cost":80000,"skills":[]}],["orc_blitzer",{"race":"orc","position":"blitzer","ma":6,"st":3,"ag":3,"av":9,"cost":80000,"skills":["Block"]}],["elf_lineman",{"race":"elf","position":"lineman","ma":7,"st":3,"ag":4,"av":7,"cost":70000,"skills":[]}],["elf_thrower",{"race":"elf","position":"thrower","ma":7,"st":3,"ag":4,"av":7,"cost":90000,"skills":["Pass"]}],["elf_catcher",{"race":"elf","position":"catcher","ma":8,"st":2,"ag":4,"av":7,"cost":90000,"skills":["Catch","Dodge","Sprint"]}],["elf_wardancer",{"race":"elf","position":"wardancer","ma":8,"st":3,"ag":4,"av":7,"cost":120000,"skills":["Block","Dodge","Leap"]}]];
 const groups=[[6,2,2,2],[6,2,2,2],[6,1,2,2]];
 const teams=[['H',"Lions d'Acier",50000],['O','Crânes Rouges',60000],['E',"Flèches d'Émeraude",50000]];
 assert.equal(TEAMS.length,3);
 for(let i=0;i<3;i++){
  const [id,name,rerollCost]=teams[i],t=TEAMS[i];
  assert.deepEqual([t.id,t.name,t.rerollCost],[id,name,rerollCost]);
  const players=expected.slice(i*4,i*4+4).flatMap(([,p],j)=>Array.from({length:groups[i][j]},()=>({role:p.position,ma:p.ma,st:p.st,ag:p.ag,av:p.av,cost:p.cost,skills:p.skills.map(s=>SKILLS[s])})));
  assert.deepEqual(t.players,players.map((profile,j)=>({id:id+String(j+1).padStart(2,'0'),profile})));
 }
});

test('historical injuries preserve all business fields and unset recovery duration',()=>{
 const expected={"badly_hurt":{"missNextMatch":false,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"broken_ribs":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"groin_strain":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"gouged_eye":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"broken_jaw":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"fractured_arm":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"fractured_leg":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"smashed_hand":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"pinched_nerve":{"missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"damaged_back":{"missNextMatch":true,"niggle":true,"modifier":null,"terminal":false,"availability":"future"},"smashed_knee":{"missNextMatch":true,"niggle":true,"modifier":null,"terminal":false,"availability":"future"},"smashed_hip":{"missNextMatch":true,"niggle":false,"modifier":{"stat":"ma","delta":-1},"terminal":false,"availability":"future"},"smashed_ankle":{"missNextMatch":true,"niggle":false,"modifier":{"stat":"ma","delta":-1},"terminal":false,"availability":"future"},"serious_concussion":{"missNextMatch":true,"niggle":false,"modifier":{"stat":"av","delta":-1},"terminal":false,"availability":"future"},"fractured_skull":{"missNextMatch":true,"niggle":false,"modifier":{"stat":"av","delta":-1},"terminal":false,"availability":"future"},"broken_neck":{"missNextMatch":true,"niggle":false,"modifier":{"stat":"ag","delta":-1},"terminal":false,"availability":"future"},"smashed_collar_bone":{"missNextMatch":true,"niggle":false,"modifier":{"stat":"st","delta":-1},"terminal":false,"availability":"future"},"dead":{"missNextMatch":false,"niggle":false,"modifier":null,"terminal":true,"availability":"future"}};
 assert.deepEqual(Object.fromEntries(data.injuries.injuries.filter(i=>i.id in expected).map(({id,durationHours,durationMatches,severity,...v})=>[id,v])),expected);
 for(const i of data.injuries.injuries.filter(i=>i.id in expected)){
  assert.equal(i.durationHours,null);
  assert.equal(i.durationMatches,i.missNextMatch?1:null);
  assert.equal(i.severity,i.terminal?'fatal':i.niggle||i.modifier?'severe':'moderate');
 }
 const light=data.injuries.injuries.filter(i=>!(i.id in expected));
 assert.deepEqual(light.map(i=>i.id),['bruise','muscle_cramp','muscle_strain','minor_sprain','muscle_contracture','minor_cut']);
 for(const {id,...i} of light)assert.deepEqual(i,{durationHours:2,missNextMatch:false,niggle:false,modifier:null,terminal:false,availability:'future',severity:'light',durationMatches:null});
 for(const change of [d=>{d.injuries.injuries=d.injuries.injuries.filter(i=>i.id!=='dead');},d=>d.injuries.injuries[0].durationHours=-1,d=>d.injuries.injuries[0].niggle=0,d=>d.injuries.injuries[0].modifier={stat:'unknown',delta:-1}]){const copy=structuredClone(data);change(copy);assert.throws(()=>validateSharedReferences(copy));}
});

test('dwarf LRB6 profiles and skills',()=>{
 for(const p of data.player_profiles.profiles.filter(p=>p.race==='dwarf')){
  assert.deepEqual(p.normalAccess,p.id==='dwarf_runner'?['G','P']:['G','S']);
  assert.deepEqual(p.doubleAccess,p.id==='dwarf_runner'?['A','S']:['A','P']);
 }
 assert.deepEqual(data.player_profiles.profiles.filter(p=>p.race==='dwarf').map(({normalAccess,doubleAccess,...p})=>p),[{"id":"dwarf_blocker","race":"dwarf","position":"blocker","ma":4,"st":3,"ag":2,"av":9,"cost":70000,"skills":["Block","Tackle","ThickSkull"]},{"id":"dwarf_runner","race":"dwarf","position":"runner","ma":6,"st":3,"ag":3,"av":8,"cost":80000,"skills":["SureHands","ThickSkull"]},{"id":"dwarf_blitzer","race":"dwarf","position":"blitzer","ma":5,"st":3,"ag":3,"av":9,"cost":80000,"skills":["Block","ThickSkull"]},{"id":"dwarf_troll_slayer","race":"dwarf","position":"troll-slayer","ma":5,"st":3,"ag":2,"av":8,"cost":90000,"skills":["Block","Dauntless","Frenzy","ThickSkull"]}]);
});
