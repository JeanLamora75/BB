import test from 'node:test';
import assert from 'node:assert/strict';
import {PortraitResolver} from '../../src/portraits/por05-resolver.mjs';
import {failure} from '../../src/portraits/por05-contract.mjs';
import {NegativeCache} from '../../src/portraits/por05-recovery.mjs';
const bytes=Buffer.from('real'),renderId='a'.repeat(64),req={playerId:'p',kind:'current'};
function fixture(overrides={}){
 let time=0;
 const r=new PortraitResolver({authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>({portrait_config:{},portrait_path:null}),inspect:async()=>({}),materialize:async()=>({bytes,renderId}),neutral:()=>Buffer.from('neutral'),now:()=>time,negative:new NegativeCache({now:()=>time,random:()=>0}),...overrides});
 return {r,advance:ms=>{time+=ms;}};
}
test('R26-01 inspect failure is suppressed and recovery counted',async()=>{
 let calls=0,broken=true;const {r,advance}=fixture({inspect:async()=>{calls++;if(broken)throw failure('CACHE_UNAVAILABLE');return {bytes,renderId};}});
 assert.equal((await r.resolve(req)).body.code,'CACHE_UNAVAILABLE');
 assert.equal((await r.resolve(req)).body.code,'CACHE_UNAVAILABLE');assert.equal(calls,1);
 assert.equal(r.metrics.get('retry:suppressed'),1);advance(2000);broken=false;
 assert.equal((await r.resolve(req)).body.status,'ready');assert.equal(calls,2);assert.equal(r.metrics.get('recovery'),1);
});
test('R26-01 changed source bypasses durable inspection failure',async()=>{
 let revision=1,calls=0;const {r}=fixture({snapshot:async()=>({portrait_config:{revision},portrait_path:null}),inspect:async()=>{calls++;if(revision===1)throw failure('INVALID_CONFIG');return {bytes,renderId};}});
 await r.resolve(req);await r.resolve(req);assert.equal(calls,1);revision=2;
 assert.equal((await r.resolve(req)).body.status,'ready');assert.equal(calls,2);
});
test('R26-02 cache failures counted separately from Python and custom',async()=>{
 const {r}=fixture({snapshot:async id=>id==='custom'?{portrait_config:null,portrait_path:'x'}:{portrait_config:{},portrait_path:null},materialize:async p=>{if(p.portrait_path)return {bytes,renderId};throw failure('CACHE_UNAVAILABLE');}});
 for(let i=0;i<5;i++)await r.resolve({...req,playerId:'p'+i});
 assert.equal(r.circuits.cache.state,'OPEN');assert.equal(r.circuits.python.state,'CLOSED');assert.equal(r.circuits.custom.state,'CLOSED');
 assert.equal((await r.resolve({...req,playerId:'custom'})).body.status,'ready');assert.equal(r.metrics.get('circuit:opened'),1);
});
test('R26-03 normal absence distinguished from incident and no sensitive diagnostics',async()=>{
 const {r}=fixture({snapshot:async id=>id==='none'?{portrait_config:null,portrait_path:null}:{portrait_config:{},portrait_path:null},inspect:async()=>{throw Error('/private/path');}});
 await r.resolve({...req,playerId:'none'});const v=await r.resolve(req);
 assert.equal(r.metrics.get('result:absence'),1);assert.equal(r.metrics.get('result:incident'),1);assert.equal(r.metrics.get('result:fallback'),2);
 assert.ok(!JSON.stringify(v.body).includes('/private/path'));
});
test('R26-04 timeout leaves underlying operation alive and releases quota on settlement',async()=>{
 let releaseOperation,finished=false,released=0;
 const {r}=fixture({resolutionMs:20,totalMs:1000,quotas:{take:(_,kind)=>kind==='costly'?()=>{released++;}:true},materialize:()=>new Promise(resolve=>{releaseOperation=()=>{finished=true;resolve({bytes,renderId});};})});
 const result=await r.resolve(req);assert.equal(result.body.code,'RESOLUTION_TIMEOUT');assert.equal(r.metrics.get('timeout'),1);assert.equal(finished,false);assert.equal(released,0);
 releaseOperation();await new Promise(resolve=>setImmediate(resolve));assert.equal(finished,true);assert.equal(released,1);
});
test('R26-04 inspection timeout produces controlled substitute',async()=>{
 const {r}=fixture({resolutionMs:15,totalMs:1000,inspect:()=>new Promise(()=>{})});
 const result=await r.resolve(req);assert.equal(result.body.code,'RESOLUTION_TIMEOUT');assert.equal(result.body.fallback,true);assert.equal(r.metrics.get('timeout'),1);
});
