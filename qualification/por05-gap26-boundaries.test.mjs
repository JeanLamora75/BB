import test from 'node:test';
import assert from 'node:assert/strict';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {NegativeCache} from '../src/portraits/por05-recovery.mjs';
import {hash,profileKey,profile,failure} from '../src/portraits/por05-contract.mjs';
const req={playerId:'p',kind:'current'},bytes=Buffer.from('real'),renderId='a'.repeat(64),player=Object.freeze({portrait_config:Object.freeze({}),portrait_path:null});
function make(overrides={}){return new PortraitResolver({authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>player,inspect:async()=>({}),materialize:async()=>({bytes,renderId}),neutral:()=>Buffer.from('neutral'),...overrides});}
test('R26-01 single materialization probe survives HTTP timeout until settlement',async()=>{
 let time=0,calls=0,settle;const negative=new NegativeCache({now:()=>time,random:()=>0});
 const sourceKey=hash(Buffer.from(JSON.stringify(['p','procedural',player.portrait_config,null,undefined,undefined,profileKey(profile(new URLSearchParams())),undefined])));
 const key='render:'+hash(Buffer.from(JSON.stringify([sourceKey,undefined])));
 for(let i=0;i<10;i++){const e=negative.fail(key,'RENDER_FAILED');time=e.until;}
 const r=make({now:()=>time,negative,resolutionMs:20,materialize:()=>{calls++;return new Promise(resolve=>{settle=resolve;});}});
 const first=await r.resolve(req);assert.equal(first.body.code,'RESOLUTION_TIMEOUT');
 time+=300000;const second=await r.resolve(req);assert.equal(second.body.code,'SERVICE_BUSY');assert.equal(calls,1);
 settle({bytes,renderId});await new Promise(resolve=>setImmediate(resolve));assert.equal(r.probes.size,0);
});
test('R26-03 remaining fallback classes preserve status and never mutate snapshot',async()=>{
 for(const code of ['INVALID_CONFIG','UNSUPPORTED_CATALOGUE','RESOURCE_UNAVAILABLE','CUSTOM_MISSING','CUSTOM_INVALID','CUSTOM_UNAVAILABLE','RENDER_FAILED','CACHE_UNAVAILABLE','SERVICE_BUSY','RESOLUTION_TIMEOUT']){
  const r=make({materialize:async()=>{throw failure(code);}});const v=await r.resolve(req);
  assert.equal(v.http,200);assert.equal(v.body.code,code);assert.equal(v.body.status,'fallback');assert.equal(v.body.renderId,null);assert.equal(v.cache,'no-store');assert.equal(v.etag,undefined);assert.deepEqual(player,{portrait_config:{},portrait_path:null});
 }
});
test('R26-03 unavailable substitute fails once and refusal has no image',async()=>{
 let calls=0;const r=make({snapshot:async()=>({portrait_config:null,portrait_path:null}),neutral:()=>{calls++;throw Error('private');}});
 const v=await r.resolve(req);assert.equal(v.http,503);assert.equal(v.body.code,'FALLBACK_UNAVAILABLE');assert.equal(calls,1);assert.equal(v.bytes,undefined);
 const denied=make({authorize:async()=> 'deny',neutral:()=>{throw Error('must not run');}});assert.equal((await denied.resolve(req)).http,403);assert.equal(denied.report()['result:refused'],1);
});
test('R26-04 expired global budget never starts another operation',async()=>{
 let time=0,calls=0;const r=make({now:()=>time,totalMs:50,authenticate:async()=>{time=60;return 'id';},authorize:async()=>{calls++;return 'allow';}});
 const v=await r.resolve(req);assert.equal(v.http,503);assert.equal(calls,0);
});
