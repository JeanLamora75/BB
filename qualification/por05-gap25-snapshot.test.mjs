import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,realpath,rm} from 'node:fs/promises';
import {execFileSync,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {getPlayer} from '../src/data-studio/services/players.mjs';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {NativeBridge,nativeDependencies} from '../src/portraits/por05-native.mjs';
const id='11111111-1111-4111-8111-111111111111',req={playerId:id,kind:'current'};
const p={size:128,format:'png',lossless:true,quality:null};
test('R25-02 exact baseline SQL and 44 fields, adapter SELECT only',async()=>{
 const file='data/schema/players-v1.sql',current=await readFile(file,'utf8');
 const baseline=execFileSync('git',['show','359b4ca5f008c1fea90bd542ad6c57ff4fe1c660:'+file],{encoding:'utf8'});
 assert.equal(current.replace(/\r\n/g,'\n'),baseline.replace(/\r\n/g,'\n'));
 const fields=current.split('CREATE TABLE public.players (')[1].split('  CONSTRAINT')[0].split('\n').map(l=>/^  ([a-z_]+) /.exec(l)?.[1]).filter(Boolean);
 assert.equal(fields.length,44);
 const row=Object.fromEntries(fields.map(k=>[k,null]));Object.assign(row,{id,portrait_config:{nested:{a:1}},revision:'fixture'});
 let reads=0;const db={query:async(sql,args)=>{reads++;assert.equal(sql,'SELECT *, updated_at::text AS revision FROM public.players WHERE id=$1');assert.deepEqual(args,[id]);return {rows:[row]};}};
 const resolver=new PortraitResolver({authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:()=>getPlayer(db,id),inspect:async player=>{player.portrait_config.nested.a=2;return {bytes:Buffer.from('fixture'),renderId:'a'.repeat(64)};},materialize:async()=>{throw Error('unexpected');},neutral:()=>Buffer.from('neutral')});
 assert.equal((await resolver.resolve(req)).body.status,'ready');assert.equal(reads,1);assert.equal(row.portrait_config.nested.a,1);assert.equal(Object.keys(row).filter(k=>k!=='revision').length,44);
});
test('R25-04 context captured once and materialization bound to projection',async()=>{
 let context={position:'lineman',team_primary:'#123456'},calls=0;const packets=[];
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-context-')));
 try{
 const bridge={cacheRoot:root,call:async packet=>{packets.push(structuredClone(packet));if(packet.action==='inspect'){context.team_primary='#abcdef';return {associated:true,renderId:'a'.repeat(64),revision:'b'.repeat(64)};}return {associated:true,renderId:'a'.repeat(64),revision:'b'.repeat(64),bytes:Buffer.from('fixture')};}};
 const player={portrait_config:{nested:{a:1}},portrait_path:null};
 const deps=nativeDependencies({bridge,customRoot:root,contextFor:async()=>{calls++;return context;}});
 const r=new PortraitResolver({...deps,authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>player,neutral:()=>Buffer.from('neutral')});
 assert.equal((await r.resolve(req)).body.status,'ready');assert.equal(calls,1);assert.equal(packets.length,2);
 assert.deepEqual(packets[0].request,packets[1].request);assert.equal(packets[1].request.context.team_primary,'#123456');assert.equal(packets[1].renderId,'a'.repeat(64));
 }finally{await rm(root,{recursive:true,force:true});}
});
test('R25-03 native POR01 validation and historical reference rejection before composition',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-history-')));const python=process.env.BB_TEST_PYTHON||'python';
 const bridge=new NativeBridge({cacheRoot:join(root,'cache'),python});
 try{
 const code=`import json
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
g=Generator(Path.cwd().resolve()).generate("human","male",mode="qualification",seed="gap25-history")
assert g["ok"],g
print(json.dumps(g["config"]))`;
 const gen=spawnSync(python,['-c',code],{encoding:'utf8',timeout:120000,maxBuffer:1048576});assert.equal(gen.status,0,gen.stderr);const config=JSON.parse(gen.stdout);
 const deps=nativeDependencies({bridge,customRoot:root,contextFor:async()=>({}),compositionMode:'qualification'});
 const good=await deps.inspect({portrait_config:config,portrait_path:null},p);assert.equal(good.associated,true);assert.equal(good.bytes,undefined);
 const invalid=structuredClone(config);delete invalid.identity;
 await assert.rejects(deps.inspect({portrait_config:invalid,portrait_path:null},p),{code:'INVALID_CONFIG'});
 const missing=structuredClone(config);missing.provenance.catalogueSha256='f'.repeat(64);
 await assert.rejects(deps.inspect({portrait_config:missing,portrait_path:null},p),{code:'RESOURCE_UNAVAILABLE'});
 const again=await deps.inspect({portrait_config:config,portrait_path:null},p);assert.equal(again.renderId,good.renderId);assert.equal(again.bytes,undefined);
 }finally{bridge.close();await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
