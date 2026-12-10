import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../../scripts/data-studio/launcher-core.mjs';
import { inspectRuntime } from '../../scripts/data-studio/doctor-core.mjs';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const spec={major:18,host:'127.0.0.1',port:55433,archiveName:'postgresql-18.7-3-windows-x64-binaries.zip'};
function fixture(state={blocked:false,binaries:'missing',archive:'missing'},owned=true){const calls=[];const a={inspect:async()=>state,consent:async()=>{calls.push('consent');return true;},cancelled:()=>false,prepareBinaries:async o=>calls.push(o.consent?'download':'extract'),prepareCluster:async()=>calls.push('cluster'),runtime:()=>({start:async()=>{calls.push('start');return {owned};},stop:async()=>calls.push('stop')}),wait:async()=>calls.push('wait')};return {a,calls};}
test('fresh launch requires consent and stops owned session',async()=>{const {a,calls}=fixture();assert.equal(await launch(a),'stopped');assert.deepEqual(calls,['consent','download','cluster','start','wait','stop']);});
test('decline does not prepare',async()=>{const {a,calls}=fixture();a.consent=async()=>false;assert.equal(await launch(a),'cancelled');assert.deepEqual(calls,[]);});
test('cached archive does not request consent',async()=>{const {a,calls}=fixture({blocked:false,binaries:'missing',archive:'present'});await launch(a);assert.deepEqual(calls,['extract','cluster','start','wait','stop']);});
test('existing binaries skipped and borrowed session not stopped',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present'},false);assert.equal(await launch(a),'detached');assert.deepEqual(calls,['cluster','start','wait']);});
test('blocked diagnostic prevents mutation',async()=>{const {a,calls}=fixture({blocked:true,code:'BB-PG-005'});await assert.rejects(launch(a),/BB-PG-005/);assert.deepEqual(calls,[]);});
test('cancelled launch does not initialize',async()=>{const {a,calls}=fixture();a.cancelled=()=>true;assert.equal(await launch(a),'cancelled');assert.deepEqual(calls,['consent']);});
test('wait failure stops owned session',async()=>{const {a,calls}=fixture();a.wait=async()=>{throw Error('wait failed')};await assert.rejects(launch(a),/wait failed/);assert.equal(calls.at(-1),'stop');});
test('failed start is not blindly stopped',async()=>{const {a,calls}=fixture();a.runtime=()=>({start:async()=>{throw Error('start failed')},stop:async()=>calls.push('stop')});await assert.rejects(launch(a),/start failed/);assert.ok(!calls.includes('stop'));});
async function disk(t){const root=await mkdtemp(join(tmpdir(),'bb-doctor-'));t.after(()=>rm(root,{recursive:true,force:true}));return root;}
test('absent runtime does not create paths',async t=>{const p=await disk(t);assert.equal((await inspectRuntime(join(p,'missing'),spec)).binaries,'missing');assert.deepEqual(await readdir(p),[]);});
test('existing lock is preserved',async t=>{const p=await disk(t);await writeFile(join(p,'preparation.lock'),'keep');assert.equal((await inspectRuntime(p,spec)).code,'BB-PG-013');assert.equal(await readFile(join(p,'preparation.lock'),'utf8'),'keep');});
test('partial cluster is preserved',async t=>{const p=await disk(t);await mkdir(join(p,'pgdata'));await writeFile(join(p,'pgdata','sentinel'),'keep');assert.equal((await inspectRuntime(p,spec)).code,'BB-PG-005');assert.equal(await readFile(join(p,'pgdata','sentinel'),'utf8'),'keep');});
test('linked config is refused',async t=>{const p=await disk(t);await mkdir(join(p,'outside'));await symlink(join(p,'outside'),join(p,'config'),'junction');assert.equal((await inspectRuntime(p,spec)).code,'BB-PG-012');});
test('partial extraction is blocked',async t=>{const p=await disk(t);await mkdir(join(p,'staging','extract-partial'),{recursive:true});assert.equal((await inspectRuntime(p,spec)).code,'BB-PG-005');});
test('incomplete binaries are blocked',async t=>{const p=await disk(t);await mkdir(join(p,'bin'));assert.equal((await inspectRuntime(p,spec)).code,'BB-PG-002');});

test('doctor recognizes original EnterpriseDB archive name',async t=>{const p=await disk(t);await mkdir(join(p,'archives'));await writeFile(join(p,'archives',spec.archiveName),'fixture');const state=await inspectRuntime(p,spec);assert.equal(state.archive,'present');assert.equal(state.binaries,'missing');assert.equal(state.blocked,false);});

test('explicit resume bypasses preparation and never stops borrowed instance',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present',cluster:'present'});a.runtime=()=>({resume:async()=>{calls.push('resume');return {owned:false};}});assert.equal(await launch(a,{resume:true}),'detached');assert.deepEqual(calls,['resume','wait']);});
test('resume refuses incomplete runtime without mutation',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present',cluster:'missing'});await assert.rejects(launch(a,{resume:true}),/existing cluster required/);assert.deepEqual(calls,[]);});
test('launcher reports preparation and lifecycle progress',async()=>{const {a}=fixture();const steps=[];a.progress=s=>steps.push(s);await launch(a);assert.deepEqual(steps,['Diagnostic local','Preparation des binaires','Preparation ou verification du cluster','Demarrage ou reprise PostgreSQL','Arret PostgreSQL']);});

test('data preparation runs before ready and owned server stops on failure',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present'});a.prepareData=async()=>{calls.push('data');throw Error('data failed');};await assert.rejects(launch(a),/data failed/);assert.deepEqual(calls,['cluster','start','data','stop']);});
test('data preparation precedes wait on success',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present'});a.prepareData=async()=>calls.push('data');await launch(a);assert.deepEqual(calls,['cluster','start','data','wait','stop']);});
test('borrowed session not stopped on data failure',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present'},false);a.prepareData=async()=>{throw Error('data failed');};await assert.rejects(launch(a),/data failed/);assert.ok(!calls.includes('stop'));});
test('resume prepares data without taking ownership',async()=>{const {a,calls}=fixture({blocked:false,binaries:'present',cluster:'present'});a.runtime=()=>({resume:async()=>({owned:false})});a.prepareData=async()=>calls.push('data');assert.equal(await launch(a,{resume:true}),'detached');assert.deepEqual(calls,['data','wait']);});
