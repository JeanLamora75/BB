import test from 'node:test';
import assert from 'node:assert/strict';
import {profile,mode,profiles,profileKey,route} from '../../src/portraits/por05-contract.mjs';
import {Quotas} from '../../src/portraits/por05-quotas.mjs';
test('default and sixteen profiles',()=>{
 assert.deepEqual(profile(new URLSearchParams()),{size:128,format:'png',lossless:true,quality:null});
 assert.equal(new Set(profiles().map(profileKey)).size,16);
 for(const p of profiles()){
  const q=new URLSearchParams({size:String(p.size),format:p.format});
  if(p.format==='webp')q.set('lossless',String(p.lossless));
  if(p.quality)q.set('quality',String(p.quality));
  assert.deepEqual(profile(q),p);
 }
});
for(const q of ['size=32','size=064','size=64&size=64','format=jpg','quality=85','format=webp&quality=85','format=webp&lossless=false&quality=90','path=x','format=png&lossless=false'])test('reject '+q,()=>assert.throws(()=>profile(new URLSearchParams(q)),{status:400}));
test('four modes preserve data',()=>{
 for(const [c,p,m] of [[null,null,'none'],[{},null,'procedural'],[null,'x','custom'],[{},'x','ambiguous']]){
  const player=Object.freeze({portrait_config:c,portrait_path:p});assert.equal(mode(player),m);
 }
});
test('route strict native UUID and hash',()=>{
 const base='/api/v1/players/12345678-1234-1234-1234-123456789abc/portrait';
 assert.equal(route(base).kind,'current');assert.equal(route(base+'/metadata').kind,'metadata');
 assert.equal(route(base+'/renders/'+'a'.repeat(64)).kind,'render');assert.equal(route(base+'/renders/../x'),null);
});
test('rolling quotas independent, concurrent releases idempotent',()=>{
 let t=0;const q=new Quotas({now:()=>t,general:2,metadata:1,costly:3,parallel:1});
 assert.ok(q.take('a','general'));assert.ok(q.take('a','general'));assert.equal(q.take('a','general'),null);
 assert.ok(q.take('a','metadata'));assert.equal(q.take('a','metadata'),null);
 const release=q.take('a','costly');assert.ok(release);assert.equal(q.take('a','costly'),null);
 release();release();assert.ok(q.take('a','costly'));assert.ok(q.take('b','costly'));
 t=60000;assert.ok(q.take('a','general'));
});
