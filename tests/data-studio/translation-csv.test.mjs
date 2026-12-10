import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {exportTranslationCsv,previewTranslationCsv,confirmTranslationCsv} from '../../src/data-studio/services/translation-csv.mjs';
async function fixture(t){
 const dir=await realpath(await mkdtemp(join(tmpdir(),'bb-loc-csv-')));t.after(()=>rm(dir,{recursive:true,force:true}));
 const root=join(dir,'locales');await mkdir(root);for(const l of ['fr','en'])await mkdir(join(root,l));
 const config=join(dir,'config.json');await writeFile(config,JSON.stringify({defaultLanguage:'en',languages:[{code:'fr',label:'Français',locale:'fr-FR'},{code:'en',label:'English',locale:'en-GB'}],domains:['items']}));
 for(const l of ['en','fr'])await writeFile(join(root,l,'items.json'),JSON.stringify({name:l==='en'?'Potion {count}':'Potion {count}',keep:'Keep',stock:{one:'{count} item',other:'{count} items'}}));
 return {options:{configFile:pathToFileURL(config),localeRoot:pathToFileURL(root+'/')},read:async l=>JSON.parse(await readFile(join(root,l,'items.json'),'utf8'))};
}
test('EN first, BOM, plural forms and roundtrip unchanged',async t=>{const {options}=await fixture(t);const csv=await exportTranslationCsv({},options);assert.ok(csv.startsWith('\uFEFFkey;en;fr\r\n'));assert.ok(csv.includes('items.stock.one;'));assert.equal((await previewTranslationCsv(csv,options)).counts.unchanged,4);});
test('preview read only, empty cells preserve values, multiline quote',async t=>{const {options,read}=await fixture(t);const csv='key;en;fr\nitems.name;New {count};\nitems.extra;"A; ""quote""\nline";Bonjour\n';const p=await previewTranslationCsv(csv,options);assert.equal(p.counts.error,0);assert.equal((await read('en')).name,'Potion {count}');await confirmTranslationCsv(csv,p.fingerprint,options);assert.equal((await read('fr')).name,'Potion {count}');assert.equal((await read('en')).extra,'A; "quote"\nline');assert.equal((await read('en')).keep,'Keep');});
test('duplicate, malformed CSV and inconsistent variables block all',async t=>{const {options,read}=await fixture(t);for(const csv of ['key;en;fr\nitems.name;Bad;\nitems.extra;New;\n','key;en;fr\nitems.extra;A;B\nitems.extra;C;D\n','key;en;fr\nitems.name.child;A;B\n']){const p=await previewTranslationCsv(csv,options);assert.ok(p.counts.error);await assert.rejects(confirmTranslationCsv(csv,p.fingerprint,options));}await assert.rejects(previewTranslationCsv('key;en;fr\nitems.extra;"unclosed',options));assert.equal((await read('en')).extra,undefined);});
test('plural forms merge and stale preview refused',async t=>{const {options,read}=await fixture(t);const csv='key;en;fr\nitems.stock.one;{count} potion;\nitems.stock.other;{count} potions;\n';const p=await previewTranslationCsv(csv,options);await confirmTranslationCsv(csv,p.fingerprint,options);assert.equal((await read('en')).stock.other,'{count} potions');assert.equal((await read('fr')).stock.other,'{count} items');await assert.rejects(confirmTranslationCsv(csv,p.fingerprint,options),/périmé/);});
test('new plural group requires other and validates both languages',async t=>{const {options,read}=await fixture(t);const invalid='key;en;fr\nitems.new.one;{count} new;\n';assert.ok((await previewTranslationCsv(invalid,options)).counts.error);const csv=invalid+'items.new.other;{count} new;{count} nouveaux\n';const p=await previewTranslationCsv(csv,options);assert.equal(p.counts.error,0);await confirmTranslationCsv(csv,p.fingerprint,options);assert.equal((await read('fr')).new.other,'{count} nouveaux');});
