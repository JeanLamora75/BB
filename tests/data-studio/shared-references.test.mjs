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
