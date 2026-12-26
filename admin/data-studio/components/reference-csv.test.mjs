import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeStructuredCsv,decodeStructuredCsv,encodeReferenceCsv} from './reference-csv.mjs';

test('round trip preserves accents, delimiters, quotes, multiline text and ordered effects',()=>{
 const columns=['code','title_fr','description_en','effects'];
 const rows=[{code:'taverne',title_fr:'Bière ; "fraîche"',description_en:'First line\r\nSecond line\nThird line',effects:['effect_b','effect_a']}];
 const csv=encodeStructuredCsv(columns,rows);
 assert.ok(csv.startsWith('\uFEFF'));
 const decoded=decodeStructuredCsv(csv);
 assert.deepEqual(decoded.columns,columns);
 assert.deepEqual(decoded.rows,[{line:2,values:{...rows[0],effects:'["effect_b","effect_a"]'}}]);
});

test('physical line numbers survive multiline cells and blank rows',()=>{
 const result=decodeStructuredCsv('code;title\r\na;"one\r\ntwo"\r\n\r\nb;last\r\n');
 assert.deepEqual(result.rows.map(r=>r.line),[2,5]);
});

test('rejects malformed rows and headers',()=>{
 for(const [input,error] of [
  ['code;code\na;b',/Ligne 1/],
  ['code;title\na',/Ligne 2/],
  ['code;title\na;"unfinished',/Ligne 2/],
  ['code;title\na;"closed"x',/Ligne 2/],
  ['code;title\na;bad"quote',/Ligne 2/],
  ['',/Ligne 1/]
 ])assert.throws(()=>decodeStructuredCsv(input),error);
});

test('empty fields and JSON arrays survive encoding',()=>{
 const columns=['code','face','weight','effects','automatic_choice'];
 const rows=[{code:'fixed',face:null,weight:null,effects:[],automatic_choice:''},{code:'dice',face:1,effects:['a']},{code:'weighted',weight:2,effects:['b','a']},{code:'choice',effects:[],automatic_choice:'true'}];
 const decoded=decodeStructuredCsv(encodeStructuredCsv(columns,rows));
 assert.deepEqual(decoded.rows.map(r=>r.values.effects),['[]','["a"]','["b","a"]','[]']);
 assert.equal(decoded.rows[0].values.face,'');
 assert.equal(decoded.rows[1].values.face,'1');
 assert.equal(decoded.rows[2].values.weight,'2');
 assert.equal(decoded.rows[3].values.automatic_choice,'true');
});

test('legacy reference export still excludes archived rows',()=>{
 assert.equal(encodeReferenceCsv({name:{}},[{code:'a',name:'A'},{code:'b',name:'B',archived:true}]),'\uFEFFcode;name\r\na;A\r\n');
});

test('legacy cascade export retains its two-column format',()=>{
 assert.equal(encodeStructuredCsv(['outcome_code','next_resolution_code'],[{outcome_code:'a',next_resolution_code:null},{outcome_code:'b',next_resolution_code:'c'}]),'\uFEFFoutcome_code;next_resolution_code\r\na;\r\nb;c\r\n');
});
