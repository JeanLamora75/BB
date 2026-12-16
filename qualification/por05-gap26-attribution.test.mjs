import test from 'node:test';
import assert from 'node:assert/strict';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {failure} from '../src/portraits/por05-contract.mjs';
const bytes=Buffer.from('real'),renderId='a'.repeat(64);
function make(overrides={}){return new PortraitResolver({authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>({portrait_config:{},portrait_path:null}),resourceEpochFor:async()=> 'epoch',inspect:async(p,q,id,c)=>c.native(async()=>({})),materialize:async()=>({bytes,renderId}),neutral:()=>Buffer.from('neutral'),...overrides});}
const req=id=>({playerId:id,kind:'current'});
test('composition failures accumulate despite successful inspections',async()=>{
 let calls=0;const r=make({materialize:async()=>{calls++;throw Object.assign(failure('RENDER_FAILED'),{dependency:'python'});}});
 for(let i=0;i<5;i++)await r.resolve(req(String(i)));
 assert.equal(r.circuits.python.state,'OPEN');assert.equal(r.circuits.inspectPython.state,'CLOSED');
 await r.resolve(req('six'));assert.equal(calls,5);assert.equal(r.report()['dependency:materialize:python'],5);
});
test('native inspection cache timeout is attributed only to inspection cache',async()=>{
 const r=make({inspect:async(p,q,id,c)=>c.native(async()=>{throw Object.assign(failure('SERVICE_BUSY'),{dependency:'cache'});})});
 for(let i=0;i<5;i++)await r.resolve(req(String(i)));
 assert.equal(r.circuits.inspectCache.state,'OPEN');assert.equal(r.circuits.inspectPython.state,'CLOSED');assert.equal(r.circuits.cache.state,'CLOSED');assert.equal(r.report()['dependency:inspect:cache'],5);
});
