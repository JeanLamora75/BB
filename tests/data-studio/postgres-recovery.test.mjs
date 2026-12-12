import test from 'node:test';
import assert from 'node:assert/strict';
import { recoverPostmasterResidue } from '../../scripts/data-studio/postgres-recovery.mjs';
import { createLifecycle } from '../../scripts/data-studio/lifecycle-core.mjs';
const expected={id:'bb',systemId:'1234',data:'c:/bb/pgsql/pgdata',host:'127.0.0.1',port:55433,major:18};
const canonical=p=>/^[a-z]:[\\/]/i.test(p)?p.replaceAll('\\','/').toLowerCase():null;
const text='11592\nC:/BB/pgsql/pgdata\n1796974810\n55433\n\n127.0.0.1\n\nready\n';
function fixture(){
  const state={text,stamp:'original'},calls={archive:0,port:0,process:0,status:0};
  const adapter={snapshot:async()=>({...state}),controlStatus:async()=>{calls.status++;return 'stopped';},processAbsent:async pid=>{calls.process++;return pid===11592;},portFree:async()=>{calls.port++;return true;},archive:async s=>{assert.deepEqual(s,state);calls.archive++;}};
  return {state,calls,adapter,run:()=>recoverPostmasterResidue(adapter,expected,canonical)};
}
test('confirmed residue is archived once after repeated checks',async()=>{const f=fixture();await f.run();assert.deepEqual(f.calls,{archive:1,port:2,process:2,status:2});});
for(const [field,value] of [['text',text.replace('C:/BB/','C:/Other/')],['text',text.replace('55433','55432')],['text',text.replace('127.0.0.1','0.0.0.0')],['text',text.replace('11592','-1')],['text',text.replace('1796974810','unknown')]]){
 test('foreign or malformed PID identity '+value.split('\n').slice(0,6).join('|'),async()=>{const f=fixture();f.state[field]=value;await assert.rejects(f.run(),/identity/);assert.equal(f.calls.archive,0);});
}
for(const [key,value] of [['controlStatus','running'],['processAbsent',false],['portFree',false],['controlStatus','unknown']]){
 test('unsafe '+key+' '+value+' blocks archive',async()=>{const f=fixture();f.adapter[key]=async()=>value;await assert.rejects(f.run(),/safety/);assert.equal(f.calls.archive,0);});
}
test('permission failure blocks archive',async()=>{const f=fixture();f.adapter.processAbsent=async()=>{throw Error('access denied');};await assert.rejects(f.run(),/denied/);assert.equal(f.calls.archive,0);});
test('changed contents or file identity blocks archive',async()=>{for(const key of ['text','stamp']){const f=fixture();let reads=0;f.adapter.snapshot=async()=>({...f.state,[key]:++reads===1?f.state[key]:'changed'});await assert.rejects(f.run(),/changed/);assert.equal(f.calls.archive,0);}});
test('process or port becoming active on recheck blocks archive',async()=>{for(const key of ['processAbsent','portFree']){const f=fixture();let checks=0;f.adapter[key]=async()=>++checks===1;await assert.rejects(f.run(),/safety/);assert.equal(f.calls.archive,0);}});
test('archive failure is propagated',async()=>{const f=fixture();f.adapter.archive=async()=>{throw Error('rename failed');};await assert.rejects(f.run(),/rename failed/);});
function lifecycle(){
 let status='pid-residue',recoveries=0,starts=0,locked=false;
 const adapter={locked:async fn=>{assert.equal(locked,false);locked=true;try{return await fn();}finally{locked=false;}},inspect:async()=>expected,status:async()=>status,portFree:async()=>true,recoverResidue:async()=>{assert.equal(locked,true);recoveries++;status='stopped';},start:async()=>{starts++;status='running';},probe:async()=>({...expected,pid:42,started:'now'}),stop:async()=>{status='stopped';}};
 return {adapter,manager:createLifecycle(adapter),counts:()=>[recoveries,starts],status:v=>{status=v}};
}
test('normal start recovers under lifecycle lock and verifies ownership',async()=>{const f=lifecycle();assert.deepEqual(await f.manager.start(),{owned:true,id:'bb'});assert.deepEqual(f.counts(),[1,1]);assert.equal(await f.manager.stop(),true);});
test('resume does not recover or start a stopped cluster with residue',async()=>{const f=lifecycle();await assert.rejects(f.manager.resume(),/uncertain status/);assert.deepEqual(f.counts(),[0,0]);});
test('stop does not recover residue',async()=>{const f=lifecycle();await f.manager.start();f.status('pid-residue');await assert.rejects(f.manager.stop(),/uncertain status/);assert.deepEqual(f.counts(),[1,1]);});
test('recovery failure or unconfirmed recovery never starts',async()=>{for(const fail of [true,false]){const f=lifecycle();f.adapter.recoverResidue=async()=>{if(fail)throw Error('denied');};await assert.rejects(f.manager.start(),fail?/denied/:/uncertain status/);assert.deepEqual(f.counts(),[0,0]);}});
test('port becoming busy after recovery blocks start',async()=>{const f=lifecycle();f.adapter.portFree=async()=>false;await assert.rejects(f.manager.start(),/port unavailable/);assert.deepEqual(f.counts(),[1,0]);});

test('Windows absolute backslash path and CRLF are accepted',async()=>{const f=fixture();f.state.text=text.replace('C:/BB/pgsql/pgdata','C:\\BB\\pgsql\\pgdata').replaceAll('\n','\r\n');await f.run();assert.equal(f.calls.archive,1);});
test('relative PID path cannot be recovered',async()=>{const f=fixture();f.state.text=text.replace('C:/BB/pgsql/pgdata','pgsql/pgdata');await assert.rejects(f.run(),/identity/);assert.equal(f.calls.archive,0);});
