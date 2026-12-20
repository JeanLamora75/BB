import test from 'node:test';
import assert from 'node:assert/strict';
import {domain,validateRecord,listRecords} from '../../src/data-studio/services/references.mjs';
import {serializeCsv,previewCsv} from '../../src/data-studio/services/csv.mjs';
import {loadLocalization} from '../../src/data-studio/services/localization.mjs';
const condition={code:'shared_test',target:'character',metric:'race',operator:'eq',value:'orc'};
test('race, role and skill conditions use shared ids',()=>{
 for(const [metric,value,operator] of [['race','orc','eq'],['role','black-orc','eq'],['role','blocker','eq'],['skills','SureHands','contains']]){
  assert.equal(validateRecord('conditions',{...condition,metric,value,operator}).value,JSON.stringify(value));
  assert.throws(()=>validateRecord('conditions',{...condition,metric,value:'unknown',operator}),/inconnue/);
 }
 assert.equal(domain.skills.SureHands[2],2);
});
test('CSV preserves legacy rows on export and refuses invalid imports',async()=>{
 const legacy={...condition,value:'unknown'};
 const db={query:async sql=>({rows:sql.includes('public.conditions')?[legacy]:[],rowCount:1})};
 assert.deepEqual(await listRecords(db,'conditions'),[legacy]);
 const csv=serializeCsv('conditions',[legacy]);
 assert.match(csv,/unknown/);
 const plan=await previewCsv(db,'conditions',csv);
 assert.equal(plan.counts.error,1);
 assert.match(plan.entries[0].error,/inconnue/);
});
test('localized labels and engine identifiers remain independent',async()=>{
 const l=await loadLocalization();
 assert.equal(l.catalogs.get('fr').get('positions.black_orc.name'),'Orc noir');
 assert.equal(l.catalogs.get('fr').get('positions.blocker.name'),'Bloqueur');
 assert.equal(l.catalogs.get('en').get('positions.blocker.name'),'Blocker');
 assert.equal(l.catalogs.get('en').get('skills.surehands.name'),'Sure Hands');
 assert.equal(validateRecord('conditions',condition).value,'"orc"');
});

test('skill effects preserve historical reference ids',()=>{
 const effect={code:'shared_skill',type:'skill_add',target:'character',metric:null,reference_code:'SureHands',value:null,modality:'permanent',duration:null,duration_condition_code:null};
 assert.equal(validateRecord('effects',effect).reference_code,'SureHands');
 assert.throws(()=>validateRecord('effects',{...effect,reference_code:'surehands'}),/incompatible/);
});

test('historical injury translations and consumer contract',async()=>{
 const expected={"badly_hurt":{"fr":"Blessure légère","en":"Badly hurt","missNextMatch":false,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"broken_ribs":{"fr":"Côtes cassées","en":"Broken ribs","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"groin_strain":{"fr":"Élongation de l’aine","en":"Groin strain","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"gouged_eye":{"fr":"Œil crevé","en":"Gouged eye","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"broken_jaw":{"fr":"Mâchoire cassée","en":"Broken jaw","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"fractured_arm":{"fr":"Bras fracturé","en":"Fractured arm","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"fractured_leg":{"fr":"Jambe fracturée","en":"Fractured leg","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"smashed_hand":{"fr":"Main écrasée","en":"Smashed hand","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"pinched_nerve":{"fr":"Nerf coincé","en":"Pinched nerve","missNextMatch":true,"niggle":false,"modifier":null,"terminal":false,"availability":"future"},"damaged_back":{"fr":"Dos endommagé","en":"Damaged back","missNextMatch":true,"niggle":true,"modifier":null,"terminal":false,"availability":"future"},"smashed_knee":{"fr":"Genou écrasé","en":"Smashed knee","missNextMatch":true,"niggle":true,"modifier":null,"terminal":false,"availability":"future"},"smashed_hip":{"fr":"Hanche écrasée","en":"Smashed hip","missNextMatch":true,"niggle":false,"modifier":{"stat":"ma","delta":-1},"terminal":false,"availability":"future"},"smashed_ankle":{"fr":"Cheville écrasée","en":"Smashed ankle","missNextMatch":true,"niggle":false,"modifier":{"stat":"ma","delta":-1},"terminal":false,"availability":"future"},"serious_concussion":{"fr":"Commotion grave","en":"Serious concussion","missNextMatch":true,"niggle":false,"modifier":{"stat":"av","delta":-1},"terminal":false,"availability":"future"},"fractured_skull":{"fr":"Fracture du crâne","en":"Fractured skull","missNextMatch":true,"niggle":false,"modifier":{"stat":"av","delta":-1},"terminal":false,"availability":"future"},"broken_neck":{"fr":"Cou brisé","en":"Broken neck","missNextMatch":true,"niggle":false,"modifier":{"stat":"ag","delta":-1},"terminal":false,"availability":"future"},"smashed_collar_bone":{"fr":"Clavicule écrasée","en":"Smashed collar bone","missNextMatch":true,"niggle":false,"modifier":{"stat":"st","delta":-1},"terminal":false,"availability":"future"},"dead":{"fr":"Décès","en":"Dead","missNextMatch":false,"niggle":false,"modifier":null,"terminal":true,"availability":"future"}};
 const l=await loadLocalization();
 assert.ok(Object.keys(expected).every(id=>Object.hasOwn(domain.injuries,id)));
 for(const [id,v] of Object.entries(expected)){
  assert.deepEqual(domain.injuries[id],{...v,durationHours:null,durationMatches:v.missNextMatch?1:null,severity:v.terminal?'fatal':v.niggle||v.modifier?'severe':'moderate'});
  for(const lang of ['fr','en'])assert.equal(l.catalogs.get(lang).get('injuries.'+id+'.name'),v[lang]);
 }
 const condition={code:'shared_injury',target:'character',metric:'injuries',operator:'contains',value:'badly_hurt'};
 assert.equal(validateRecord('conditions',condition).value,'"badly_hurt"');
 assert.throws(()=>validateRecord('conditions',{...condition,value:'unknown'}));
 const effect={code:'shared_injury',type:'injury_add',target:'character',metric:null,reference_code:'badly_hurt',value:null,modality:'instant',duration:null,duration_condition_code:null};
 assert.equal(validateRecord('effects',effect).reference_code,'badly_hurt');
 assert.throws(()=>validateRecord('effects',{...effect,reference_code:'unknown'}));
});
