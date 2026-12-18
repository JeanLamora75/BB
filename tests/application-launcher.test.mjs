import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer,request} from 'node:http';
import {once} from 'node:events';
import {runApplicationSession,serveUntilStopped,closeHttp,safeDiagnostic} from '../scripts/app-launcher-core.mjs';
import {createLifecycle} from '../scripts/data-studio/lifecycle-core.mjs';

const fixture=({state='stopped',free=true}={})=>{
  const controller=new AbortController(),events=[];
  const expected={id:'fixture',systemId:'42',data:'c:/bb',host:'127.0.0.1',port:55433,major:18};
  const runtime=createLifecycle({
    locked:fn=>fn(),inspect:async()=>expected,status:async()=>state,portFree:async()=>free,
    recoverResidue:async()=>{events.push('archive');state='stopped';},
    start:async()=>{events.push('pg:start');state='running';},
    probe:async()=>({...expected,pid:42,started:'now'}),
    stop:async()=>{events.push('pg:stop');state='stopped';}
  });
  const session={signal:controller.signal,runtime,serve:async()=>{events.push('http:start');controller.abort();},close:async()=>events.push('http:close','pool:close')};
  return {controller,events,session};
};
test('launcher orders server startup and shutdown when owning the database',async()=>{
  const f=fixture();await runApplicationSession(f.session);
  assert.deepEqual(f.events,['pg:start','http:start','http:close','pool:close','pg:stop']);
});
test('launcher recovers a confirmed stale PID using existing lifecycle',async()=>{
  const f=fixture({state:'pid-residue'});await runApplicationSession(f.session);
  assert.deepEqual(f.events,['archive','pg:start','http:start','http:close','pool:close','pg:stop']);
});
test('launcher reuses an existing database without stopping it',async()=>{
  const f=fixture({state:'running'});await runApplicationSession(f.session);
  assert.deepEqual(f.events,['http:start','http:close','pool:close']);
});
test('launcher refuses occupied database port and does not start HTTP',async()=>{
  const f=fixture({free:false});await assert.rejects(runApplicationSession(f.session),/port unavailable/);
  assert.deepEqual(f.events,['http:close','pool:close']);
});
test('launcher closes owned database after a failed application setup',async()=>{
  const f=fixture();const primary=Error('startup');
  await assert.rejects(runApplicationSession({...f.session,serve:async()=>{throw primary;}}),e=>e===primary);
  assert.deepEqual(f.events,['pg:start','http:close','pool:close','pg:stop']);
});
test('launcher never stops DB when HTTP or pool cleanup fails',async()=>{
  const f=fixture();const cleanup=Error('close failed');
  await assert.rejects(runApplicationSession({...f.session,close:async()=>{throw cleanup;}}),e=>e===cleanup);
  assert.deepEqual(f.events,['pg:start','http:start']);
});
test('launcher does not mask original startup error with cleanup failure',async()=>{
  const f=fixture();const primary=Error('startup'),secondary=Error('cleanup');let reported;
  await assert.rejects(runApplicationSession({...f.session,serve:async()=>{throw primary;},close:async()=>{throw secondary;},cleanupError:(_stage,error)=>{reported=error;}}),e=>e===primary);
  assert.equal(reported,secondary);
});
test('abort during PG startup skips HTTP and still stops owned instance',async()=>{
  const f=fixture();const runtime=f.session.runtime;
  f.session.runtime={start:async()=>{const r=await runtime.start();f.controller.abort();return r;},stop:()=>runtime.stop()};
  await runApplicationSession(f.session);
  assert.deepEqual(f.events,['pg:start','http:close','pool:close','pg:stop']);
});
test('external or public-only mode does not operate a local database',async()=>{
  const f=fixture();await runApplicationSession({...f.session,runtime:null});
  assert.deepEqual(f.events,['http:start','http:close','pool:close']);
});
test('HTTP startup abort and closure release the port for immediate restart',async()=>{
  const server=createServer((_req,res)=>res.end('ok'));const controller=new AbortController();
  let ready;const started=new Promise(resolve=>{ready=resolve});
  const wait=serveUntilStopped(server,{port:0,signal:controller.signal,onReady:ready});
  const {port}=await started;
  controller.abort();await wait;await closeHttp(server);
  const next=createServer();next.listen(port,'127.0.0.1');await once(next,'listening');await closeHttp(next);
});
test('HTTP port collision reports EADDRINUSE without closing the existing listener',async()=>{
  const first=createServer();first.listen(0,'127.0.0.1');await once(first,'listening');
  try{
    const second=createServer();await assert.rejects(serveUntilStopped(second,{port:first.address().port,signal:new AbortController().signal}),{code:'EADDRINUSE'});
    await closeHttp(second);assert.equal(first.listening,true);
  }finally{await closeHttp(first);}
});
test('HTTP shutdown waits for active requests before releasing database',async()=>{
  let finish,received,ready;const arrival=new Promise(r=>{received=r}),started=new Promise(r=>{ready=r});
  const server=createServer((_req,res)=>{finish=()=>res.end('ok');received();});
  const controller=new AbortController();const wait=serveUntilStopped(server,{port:0,signal:controller.signal,onReady:ready});
  const {port}=await started;
  const response=new Promise((resolve,reject)=>{const req=request({host:'127.0.0.1',port},res=>{res.resume();res.on('end',resolve);});req.on('error',reject);req.end();});
  await arrival;controller.abort();await wait;let closed=false;const closing=closeHttp(server).then(()=>{closed=true;});
  await new Promise(r=>setImmediate(r));assert.equal(closed,false);finish();await response;await closing;assert.equal(closed,true);
});
test('diagnostic shows safe stage codes, never credentials, URL or unclassified errors',()=>{
  assert.equal(safeDiagnostic(Object.assign(Error('postgresql://user:secret@localhost/db'),{code:'ECONNREFUSED'})),'ECONNREFUSED');
  assert.equal(safeDiagnostic(Object.assign(Error('residual PID safety checks failed'),{bbDiagnostic:'PID_STILL_USED_OR_UNCONFIRMED'})),'residual PID safety checks failed ; PID_STILL_USED_OR_UNCONFIRMED');
  assert.equal(safeDiagnostic(Error('password=secret')),'Cause non classifiee');
});
