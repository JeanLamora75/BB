import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRecord,listRecords,saveRecord} from '../../src/data-studio/services/references.mjs';
import {startDataStudio} from '../../scripts/data-studio/server.mjs';
test('allowlist rejects SQL identifiers and hidden fields',()=>{assert.throws(()=>validateRecord('sim_teams',{code:'a'}));assert.throws(()=>validateRecord('sponsors',{code:'a',name_key:'a',unknown:1}));});
test('stable codes and bounded numbers',()=>{assert.throws(()=>validateRecord('sponsors',{code:'other',name_key:'a'},'original'));assert.throws(()=>validateRecord('items',{code:'x',name_key:'x',kind:'equipment',resolution_code:'r',price:-1}));});
test('effect target and duration validation',()=>assert.throws(()=>validateRecord('effects',{code:'x',type:'treasury_delta',target:'character',value:1,duration_matches:null})));
test('parameterized insert and read',async()=>{const calls=[];const db={query:async(s,v)=>{calls.push([s,v]);return {rowCount:1,rows:[{code:'a'}]};}};await saveRecord(db,'sponsors',{code:'a',name_key:"x'"});assert.ok(!calls[0][0].includes("x'"));assert.deepEqual(calls[0][1],['a',"x'"]);await listRecords(db,'sponsors');});
test('local HTTP allowlist and mutation token',async()=>{const s=await startDataStudio({port:0,db:{check:async()=>{},query:async()=>({rows:[],rowCount:0}),close:async()=>{}}});try{assert.equal((await fetch(s.url)).status,200);assert.equal((await fetch(s.url+'api/references/sim_teams')).status,404);assert.equal((await fetch(s.url+'api/references/sponsors',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403);assert.equal((await fetch(s.url+'api/config',{headers:{Origin:'https://example.com'}})).status,403);}finally{await s.close();}});
