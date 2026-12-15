import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyIncident} from '../src/portraits/por05-taxonomy.mjs';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {failure} from '../src/portraits/por05-contract.mjs';
const bytes=Buffer.from('real'),renderId='a'.repeat(64),req={playerId:'p',kind:'current'};
function make(overrides={}){return new PortraitResolver({authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>({portrait_config:{},portrait_path:null}),inspect:async()=>({}),materialize:async()=>({bytes,renderId}),neutral:()=>Buffer.from('neutral'),...overrides});}
test('D41 D101 six families and recovery by internal cause',()=>{
 const rows=[['NO_PORTRAIT','E1','none'],['INVALID_REQUEST','E2','none'],['INVALID_CONFIG','E3','durable'],['RESOURCE_UNAVAILABLE','E4','durable'],['CACHE_UNAVAILABLE','E5','backoff'],['FALLBACK_UNAVAILABLE','E6','none']];
 for(const [code,family,recovery] of rows)assert.deepEqual(classifyIncident(code),{code,family,recovery,retryable:recovery==='backoff'});
 assert.equal(classifyIncident('RENDER_FAILED','durable').family,'E6');
 assert.equal(classifyIncident('RENDER_FAILED','durable').recovery,'durable');
 assert.equal(classifyIncident('ACCESS_DENIED','durable').family,'E2');
});
test('D101 trusted durable technical cause selects retention not backoff',async()=>{
 let time=0,calls=0;const r=make({now:()=>time,materialize:async()=>{calls++;throw Object.assign(failure('RENDER_FAILED'),{recovery:'durable'});}});
 const first=await r.resolve(req);assert.equal(first.body.retryable,false);time=60001;
 await r.resolve(req);assert.equal(calls,1);assert.equal(r.report()['family:E6'],1);
});
test('D66 bounded mode and result cross counters',async()=>{
 const players={none:{portrait_config:null,portrait_path:null},ambiguous:{portrait_config:{},portrait_path:'x'},procedural:{portrait_config:{},portrait_path:null},custom:{portrait_config:null,portrait_path:'x'}};
 const r=make({snapshot:async id=>players[id]});
 for(const id of Object.keys(players))await r.resolve({...req,playerId:id});
 await r.resolve({...req,playerId:'procedural',kind:'metadata'});
 await r.resolve({...req,params:new URLSearchParams('bad=1')});
 const m=r.report();for(const k of ['none:absence','ambiguous:fallback','procedural:success','custom:success','procedural:metadata','unknown:error'])assert.equal(m['resolution:'+k],1);
 assert.equal(Object.keys(m).filter(k=>k.startsWith('resolution:')).length,6);
});
test('D106 one projection inspection and one costly attempt, no internal retry',async()=>{
 let inspections=0,renders=0;
 const r=make({resourceEpochFor:async()=> 'epoch',inspect:async(p,q,id,c)=>c.native(async()=>{inspections++;return {}; }),materialize:async()=>{renders++;throw failure('RENDER_FAILED');}});
 await r.resolve(req);assert.equal(inspections,1);assert.equal(renders,1);assert.equal(r.report()['attempt:materialize'],1);
 const duplicate=make({resourceEpochFor:async()=> 'epoch',inspect:async(p,q,id,c)=>{await c.native(async()=>{inspections++;return {};});return c.native(async()=>{inspections++;return {};});}});
 const v=await duplicate.resolve(req);assert.equal(v.body.code,'SERVICE_BUSY');assert.equal(inspections,2);
});
