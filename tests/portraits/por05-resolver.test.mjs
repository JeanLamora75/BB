import test from 'node:test';
import assert from 'node:assert/strict';
import {PortraitResolver} from '../../src/portraits/por05-resolver.mjs';
const bytes=Buffer.from('fixture'),renderId='a'.repeat(64),playerId='p';
function fixture(overrides={}){
 let calls=0;
 const r=new PortraitResolver({authenticate:async()=> 'identity',authorize:async()=> 'allow',snapshot:async()=>({portrait_config:{},portrait_path:null}),inspect:async()=>({}),materialize:async()=>{calls++;return {bytes,renderId};},neutral:()=>Buffer.from('neutral'),...overrides});
 return {r,calls:()=>calls};
}
const req={playerId,kind:'current'};
test('metadata does not compose',async()=>{const {r,calls}=fixture();assert.equal((await r.resolve({...req,kind:'metadata'})).body.status,'not_materialized');assert.equal(calls(),0);});
test('authorization precedes cache and 304',async()=>{let allowed=true;const {r}=fixture({authorize:async()=>allowed?'allow':'hidden',inspect:async()=>({bytes,renderId})});const a=await r.resolve(req);assert.equal(a.http,200);assert.equal((await r.resolve({...req,ifNoneMatch:a.etag})).http,304);allowed=false;const b=await r.resolve({...req,ifNoneMatch:a.etag});assert.equal(b.http,404);assert.equal(b.bytes,undefined);});
test('immutable association required',async()=>{const {r,calls}=fixture();assert.equal((await r.resolve({...req,kind:'render',renderId})).http,404);assert.equal(calls(),0);});
test('ambiguous and none are neutral without mutation',async()=>{for(const p of [{portrait_config:null,portrait_path:null},{portrait_config:{},portrait_path:'x'}]){const {r,calls}=fixture({snapshot:async()=>Object.freeze(p)});const a=await r.resolve(req);assert.equal(a.body.fallback,true);assert.equal(a.cache,'no-store');assert.equal(calls(),0);}});
test('authorization unavailable is fail closed',async()=>{const {r,calls}=fixture({authorize:async()=>{throw Error('private');}});const a=await r.resolve(req);assert.equal(a.http,503);assert.equal(a.bytes,undefined);assert.equal(calls(),0);});
test('one attempted resolution then suppression',async()=>{let calls=0;const {r}=fixture({materialize:async()=>{calls++;throw Object.assign(Error(),{code:'SERVICE_BUSY'});}});assert.equal((await r.resolve(req)).body.code,'SERVICE_BUSY');assert.equal((await r.resolve(req)).body.code,'SERVICE_BUSY');assert.equal(calls,1);});
