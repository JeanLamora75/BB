import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {canonicalJson,csvTable,exportMatch,simulateExport} from '../dist/export/match.js';
import {sha256,hashCanonical,matchFingerprints} from '../dist/export/hash.js';
import {validateReplay} from '../dist/replay/replay.js';
test('L06-E canonical JSON ignores object ordering, preserves arrays and rejects invalid data',()=>{
 assert.equal(canonicalJson({z:1,a:{y:2,b:null}}),'{"a":{"b":null,"y":2},"z":1}');
 assert.notEqual(canonicalJson([1,2]),canonicalJson([2,1]));
 for(const bad of [undefined,NaN,Infinity,1n,new Date(),[,,],{a:undefined}])assert.throws(()=>canonicalJson(bad));
 const cyclic={};cyclic.a=cyclic;assert.throws(()=>canonicalJson(cyclic),/Cycle/);
});
test('L06-E SHA-256 matches standard vectors and Node crypto including Unicode',async()=>{
 assert.equal(await sha256(''),'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
 assert.equal(await sha256('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 const s='Équipe 🏈';assert.equal(await sha256(s),createHash('sha256').update(s,'utf8').digest('hex'));
 assert.equal(await hashCanonical({z:2,a:1}),await hashCanonical({a:1,z:2}));
});
test('L06-E CSV quoting, null, zero, spreadsheet text protection and column count',()=>{
 assert.equal(csvTable(['a','b','c','d'],[[null,0,'a,b','a"b'],['=1+1',-2,'x\ny','é']]),'a,b,c,d\r\n,0,"a,b","a""b"\r\n\'=1+1,-2,"x\ny",é\r\n');
 assert.throws(()=>csvTable(['a'],[[1,2]]));
});
test('L06-E full exports roundtrip and deterministic fingerprints in Node',async()=>{
 const args=[[TEAMS[0],TEAMS[1]],['A','A'],17,1];
 const a=simulateMatch(...args),b=simulateMatch(...args);
 const ex=exportMatch(a),other=exportMatch(b);
 assert.equal(ex.json,other.json);assert.equal(ex.playersCsv,other.playersCsv);
 assert.equal(ex.teamsCsv,other.teamsCsv);assert.equal(ex.aiCsv,other.aiCsv);assert.equal(ex.eventsCsv,other.eventsCsv);
 const parsed=JSON.parse(ex.json);assert.deepEqual(parsed.replay,a.replay);validateReplay(parsed.replay);
 assert.equal(parsed.individual.players.length,TEAMS[0].players.length+TEAMS[1].players.length);
 assert.equal(parsed.individual.players[0].starPlayerPoints,null);
 assert.match(ex.playersCsv,/^id,side,rosterId,/);assert.match(ex.eventsCsv,/^seq,version,type,data/);
 const h=await matchFingerprints(a);assert.deepEqual(h,await matchFingerprints(b));
 assert.equal(Object.keys(h.sections).length,9);assert.match(h.combined,/^[a-f0-9]{64}$/);
 assert.equal(h.sections.journal,createHash('sha256').update(canonicalJson(a.events)).digest('hex'));
 assert.notEqual(await hashCanonical({...parsed.summary,score:[99,99]}),h.sections.result);
});
test('L06-E failed simulation preserves partial evidence without manufacturing success',()=>{
 const args=[[TEAMS[0],TEAMS[1]],['invalid','invalid'],17,1];
 const a=simulateExport(...args),b=simulateExport(...args);
 assert.equal(a.archive.status,'failure');assert.equal(a.json,b.json);
 assert.ok(a.archive.partial);assert.ok(a.archive.partial.events.length>0);
 assert.ok(a.archive.partial.frames.length>0);assert.ok(a.archive.error.step>0);
 assert.equal(a.archive.replay,undefined);assert.equal(a.playersCsv,undefined);
});
