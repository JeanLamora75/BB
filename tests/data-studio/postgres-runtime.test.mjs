import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifecycle } from '../../scripts/data-studio/lifecycle-core.mjs';
const expected={id:'bb',systemId:'1234',data:'C:/BB/pgdata',host:'127.0.0.1',port:55433,major:18};
function fixture(){
  let running=false,free=true,instance={...expected,pid:42,started:'2026-01-01T00:00:00Z'},starts=0,stops=0,busy=false;
  const adapter={locked:async fn=>{if(busy)throw Error('locked');busy=true;try{return await fn();}finally{busy=false;}},inspect:async()=>({...expected}),status:async()=>running?'running':'stopped',portFree:async()=>free,start:async()=>{starts++;running=true;},probe:async()=>({...instance}),stop:async()=>{stops++;running=false;}};
  return {adapter,manager:createLifecycle(adapter),counts:()=>[starts,stops],running:v=>{running=v},free:v=>{free=v},change:v=>{instance={...instance,...v}}};
}
test('starts, verifies and stops only its own instance',async()=>{const f=fixture();assert.deepEqual(await f.manager.start(),{owned:true,id:'bb'});assert.equal(await f.manager.stop(),true);assert.deepEqual(f.counts(),[1,1]);});
test('reuses recognized instance without acquiring stop rights',async()=>{const f=fixture();f.running(true);assert.deepEqual(await f.manager.start(),{owned:false,id:'bb'});await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[0,0]);});
test('rejects foreign port before launch',async()=>{const f=fixture();f.free(false);await assert.rejects(f.manager.start(),/port unavailable/);assert.deepEqual(f.counts(),[0,0]);});
for(const [field,value] of Object.entries({systemId:'999',data:'C:/SMN/pgdata',host:'0.0.0.0',port:55432,major:17,id:'foreign'}))test('rejects foreign '+field,async()=>{const f=fixture();f.running(true);f.change({[field]:value});await assert.rejects(f.manager.start(),/identity/);await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[0,0]);});
test('failed authenticated probe never authorizes stop',async()=>{const f=fixture();f.adapter.probe=async()=>{throw Error('authentication failed')};await assert.rejects(f.manager.start(),/authentication/);await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[1,0]);});
test('failed start is not blindly stopped',async()=>{const f=fixture();f.adapter.start=async()=>{throw Error('startup failed')};await assert.rejects(f.manager.start(),/startup/);await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[0,0]);});
test('replaced process is never stopped',async()=>{const f=fixture();await f.manager.start();f.change({pid:43,started:'later'});await assert.rejects(f.manager.stop(),/ownership changed/);assert.deepEqual(f.counts(),[1,0]);});
test('same pid with new start time is never stopped',async()=>{const f=fixture();await f.manager.start();f.change({started:'later'});await assert.rejects(f.manager.stop(),/ownership changed/);assert.deepEqual(f.counts(),[1,0]);});
test('stop must be confirmed',async()=>{const f=fixture();await f.manager.start();f.adapter.stop=async()=>{};await assert.rejects(f.manager.stop(),/stop unconfirmed/);});
test('second manager cannot stop first manager instance',async()=>{const f=fixture();await f.manager.start();const second=createLifecycle(f.adapter);assert.equal((await second.start()).owned,false);await assert.rejects(second.stop(),/not owned/);assert.equal(await f.manager.stop(),true);});
test('repeat start preserves ownership only for same instance',async()=>{const f=fixture();await f.manager.start();assert.equal((await f.manager.start()).owned,true);assert.equal(await f.manager.stop(),true);assert.deepEqual(f.counts(),[1,1]);});
test('uncertain status fails closed',async()=>{const f=fixture();f.adapter.status=async()=> 'unknown';await assert.rejects(f.manager.start(),/uncertain status/);assert.deepEqual(f.counts(),[0,0]);});
test('changed local cluster identity prevents stop',async()=>{const f=fixture();await f.manager.start();f.adapter.inspect=async()=>({...expected,id:'other'});await assert.rejects(f.manager.stop(),/identity/);assert.deepEqual(f.counts(),[1,0]);});
test('already stopped instance clears ownership without stop command',async()=>{const f=fixture();await f.manager.start();f.running(false);assert.equal(await f.manager.stop(),false);await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[1,0]);});
test('invalid process identity never grants stop rights',async()=>{const f=fixture();f.change({pid:0});await assert.rejects(f.manager.start(),/identity/);await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[1,0]);});
test('unconfirmed startup never grants stop rights',async()=>{const f=fixture();f.adapter.start=async()=>{};await assert.rejects(f.manager.start(),/startup unconfirmed/);await assert.rejects(f.manager.stop(),/not owned/);});
test('concurrent operation is refused by the adapter lock',async()=>{const f=fixture();let release,entered;const gate=new Promise(r=>{release=r}),ready=new Promise(r=>{entered=r});f.adapter.start=async()=>{entered();await gate;f.running(true);};const first=f.manager.start();await ready;await assert.rejects(f.manager.start(),/locked/);release();assert.equal((await first).owned,true);});

test('resume verifies running instance without acquiring stop rights',async()=>{const f=fixture();f.running(true);assert.deepEqual(await f.manager.resume(),{owned:false,id:'bb'});await assert.rejects(f.manager.stop(),/not owned/);assert.deepEqual(f.counts(),[0,0]);});
test('resume never starts a stopped instance',async()=>{const f=fixture();await assert.rejects(f.manager.resume(),/not running/);assert.deepEqual(f.counts(),[0,0]);});
test('resume rejects foreign identity',async()=>{const f=fixture();f.running(true);f.change({id:'foreign'});await assert.rejects(f.manager.resume(),/identity/);assert.deepEqual(f.counts(),[0,0]);});
test('identity SQL trims the newline written by cluster initialization',async()=>{const {identityQuery}=await import('../../scripts/data-studio/postgres-runtime.mjs');assert.ok(identityQuery.includes("btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9))"));});

test('control returns when controller exits even with a surviving descendant',async()=>{
  const {runControl}=await import('../../scripts/data-studio/postgres-runtime.mjs');
  const code="const {spawn}=require('node:child_process');const c=spawn(process.execPath,['-e','setTimeout(()=>{},1800)'],{stdio:'inherit'});c.unref();";
  const start=Date.now();await runControl(process.execPath,['-e',code],{timeout:1000});assert.ok(Date.now()-start<1500);
});
test('control rejects nonzero exit',async()=>{const {runControl}=await import('../../scripts/data-studio/postgres-runtime.mjs');await assert.rejects(runControl(process.execPath,['-e','process.exit(3)']),{exitCode:3});});
test('control times out without waiting for descendant pipes',async()=>{const {runControl}=await import('../../scripts/data-studio/postgres-runtime.mjs');await assert.rejects(runControl(process.execPath,['-e','setInterval(()=>{},1000)'],{timeout:100}),/timed out/);});
