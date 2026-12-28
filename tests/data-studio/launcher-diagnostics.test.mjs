import test from 'node:test';
import assert from 'node:assert/strict';
import {launch} from '../../scripts/data-studio/launcher-core.mjs';
import {runControl,readControlStatus} from '../../scripts/data-studio/postgres-runtime.mjs';
import {recoverPostmasterResidue} from '../../scripts/data-studio/postgres-recovery.mjs';
import {inspectSponsorsImages,checkStartupPair} from '../../scripts/data-studio/sponsors-images-core.mjs';
import {tablesFor} from '../../scripts/data-studio/schema-core.mjs';
test('native status exit 3 means stopped, 0 running, any other code blocks',async()=>{
 for(const [code,state] of [[0,'running'],[3,'stopped']])assert.equal(await readControlStatus(()=>runControl(process.execPath,['-e','process.exit('+code+')'])),state);
 await assert.rejects(readControlStatus(()=>runControl(process.execPath,['-e','process.exit(4)'])),e=>e.bbDiagnostic==='PG_CTL_STATUS_4');
});
test('schema error keeps initial stage even if stopping succeeds or fails',async()=>{
 for(const fail of [false,true]){
  let stage='',stops=0;const primary=Error('BB-DATA-003'),cleanup=Error('stop failed');
  const a={inspect:async()=>({blocked:false,binaries:'present'}),cancelled:()=>false,prepareCluster:async()=>{},runtime:()=>({start:async()=>({owned:true}),stop:async()=>{stops++;if(fail)throw cleanup;}}),prepareData:async()=>{stage='Verification du contrat sponsors/images';throw primary;},progress:s=>{stage=s;},currentStage:()=>stage};
  await assert.rejects(launch(a),e=>e===primary&&e.bbStage==='Verification du contrat sponsors/images'&&e.bbCleanupError===(fail?cleanup:undefined));assert.equal(stops,1);
 }
});
test('residue refusal identifies its failing guard without archiving',async()=>{
 const expected={data:'c:/bb',host:'127.0.0.1',port:55433},snapshot={text:'7648\nC:/BB\n1797078785\n55433\n\n127.0.0.1\n\nready\n',stamp:'same'};
 for(const [key,value,reason] of [['controlStatus','running','SERVER_NOT_STOPPED'],['processAbsent',false,'PID_STILL_USED_OR_UNCONFIRMED'],['portFree',false,'PORT_BUSY_OR_UNCONFIRMED']]){
  let archived=false;const a={snapshot:async()=>snapshot,controlStatus:async()=>'stopped',processAbsent:async()=>true,portFree:async()=>true,archive:async()=>{archived=true;}};a[key]=async()=>value;
  await assert.rejects(recoverPostmasterResidue(a,expected,v=>v.toLowerCase()),e=>e.bbDiagnostic===reason);assert.equal(archived,false);
 }
});
test('startup schema diagnostics identify business database and refuse unknown relations without DDL',async()=>{
 const messages=[],calls=[];const factory=database=>({connect:async()=>{},end:async()=>{},query:async sql=>{
  calls.push(sql);
  if(sql.startsWith('SELECT current_database'))return {rows:[{database,role:'bb_owner',owner:'bb_owner',id:'fixture'}]};
  if(sql.includes('FROM pg_class c JOIN'))return {rows:database==='bb'?[...tablesFor(database),'unrecognized_fixture'].map(name=>({name,kind:'r',owner:'bb_owner'})):[]};
  if(sql.includes("to_regclass('bb_game.migrations')"))return {rows:[{present:false}]};
  throw Error('unexpected query');
 }});
 await assert.rejects(checkStartupPair(factory,'fixture',{report:s=>messages.push(s)}),/BB-DATA-003/);
 assert.ok(messages.some(s=>s.includes('bb : contrat sponsors/images incompatible')));assert.ok(messages.some(s=>s.includes('unrecognized_fixture')));assert.ok(calls.every(s=>s.startsWith('SELECT')));
});
