import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLocalization} from '../../src/data-studio/services/localization.mjs';
import {listTranslations} from '../../src/data-studio/services/translation-manager.mjs';
import {businessLocalization,resolveBusinessName,resolveMessages} from '../../src/data-studio/services/localization-integration.mjs';
test('business keys missing from all catalogs included in coverage, invalid keys reported',async()=>{
 const base=await listTranslations(),calls=[];
 const db={query:async(sql)=>{calls.push(sql);return {rows:[{domain:'items',code:'item_a',name_key:'items.missing.name'},{domain:'events',code:'evt',name_key:'test.brawl'},{domain:'sponsors',code:'sponsor',name_key:'../invalid'}]};}};
 const report=await businessLocalization(db);
 assert.equal(calls.length,1);assert.match(calls[0],/^SELECT/);assert.doesNotMatch(calls[0],/INSERT|UPDATE|DELETE/);
 const missing=report.rows.find(r=>r.key==='items.missing.name');assert.deepEqual(missing.values,{fr:null,en:null});assert.equal(missing.references[0].code,'item_a');assert.equal(report.invalidKeys.length,1);
 assert.equal(report.coverage[0].total,base.coverage[0].total+1);
});
test('business names fallback English, preserve key on invalid names',async()=>{
 const b=await loadLocalization();b.catalogs.get('fr').delete('test.brawl');
 assert.equal(resolveBusinessName(b,'fr','test.brawl').text,'Tavern brawl');
 assert.equal(resolveBusinessName(b,'en','items.missing.name').text,'items.missing.name');
 assert.equal(resolveBusinessName(b,'en','laboratory.potions').invalid,true);
});
test('FR EN state presentation without changing state',async()=>{
 const state=Object.freeze({health:100,strength:4,treasury:2500,stock:2});
 const messages=[{key:'laboratory.health',params:{health:state.health}},{key:'laboratory.potions',params:{count:state.stock}},{key:'laboratory.treasury',params:{amount:state.treasury}}];
 const en=await resolveMessages({language:'en',messages}),fr=await resolveMessages({language:'fr',messages});
 assert.equal(en[1].text,'2 potions remaining');assert.equal(fr[1].text,'2 potions restantes');
 assert.notEqual(en[2].text,fr[2].text);assert.deepEqual(state,{health:100,strength:4,treasury:2500,stock:2});
});
