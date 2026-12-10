import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLocalization,translate,parseDictionary,flattenDictionary,validateCatalogs} from '../../src/data-studio/services/localization.mjs';
test('FR and EN catalogs, real files and stable fixture keys',async()=>{
 const b=await loadLocalization();
 assert.equal(translate(b,'fr','test.brawl').text,'Bagarre à la taverne');
 assert.equal(translate(b,'en','test.brawl').text,'Tavern brawl');
 assert.equal(translate(b,'en','items.talisman.name').text,'Talisman');
});
test('fallback French then technical key and explicit missing marker',async()=>{
 const b=await loadLocalization();b.catalogs.get('en').delete('test.brawl');
 assert.deepEqual(translate(b,'en','test.brawl'),{text:'Bagarre à la taverne',key:'test.brawl',language:'en',source:'fr',fallback:true,missing:true});
 assert.equal(translate(b,'en','items.unknown').text,'items.unknown');
});
test('plural categories and variables using Intl',async()=>{
 const b=await loadLocalization();
 assert.equal(translate(b,'fr','laboratory.potions',{count:1}).text,'1 potion restante');
 assert.equal(translate(b,'en','laboratory.potions',{count:2}).text,'2 potions remaining');
 assert.equal(translate(b,'en','laboratory.potions',{count:0}).text,'0 potions remaining');
 assert.equal(translate(b,'en','events.tavern_brawl.notification',{character:'Gorbad'}).text,'Gorbad was involved in a brawl.');
 assert.throws(()=>translate(b,'en','laboratory.potions',{}));
 assert.throws(()=>translate(b,'en','events.tavern_brawl.notification',{}));
});
test('strict JSON rejects duplicate escaped keys, invalid types and unsafe names',()=>{
 for(const t of ['{"a":"x","a":"y"}','{"a":"x","\\u0061":"y"}','{"a":42}','{"a":[]}','{"a":"x",}','{"__proto__":"x"}','{"a":"x"} garbage'])assert.throws(()=>parseDictionary(t));
 assert.equal(parseDictionary('{"a":"é\\n\\"x\\""}').a,'é\n"x"');
});
test('plural consistency and cross-language parameter mismatch',async()=>{
 assert.throws(()=>flattenDictionary(parseDictionary('{"p":{"one":"{count} item"}}')));
 assert.throws(()=>flattenDictionary(parseDictionary('{"p":{"one":"{count} item","other":"{n} items"}}')));
 const b=await loadLocalization();b.catalogs.get('en').set('test.brawl','{other}');
 assert.throws(()=>validateCatalogs(b.catalogs,b.config));
});
test('reject invalid language and paths, substitution does not execute or reparse',async()=>{
 const b=await loadLocalization();
 assert.throws(()=>translate(b,'../fr','test.brawl'));
 assert.throws(()=>translate(b,'fr','test.__proto__'));
 assert.equal(translate(b,'en','events.tavern_brawl.notification',{character:'{count} <b>'}).text,'{count} <b> was involved in a brawl.');
});
