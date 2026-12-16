import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,writeFile,mkdir,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {nativeDependencies,NativeBridge} from '../src/portraits/por05-native.mjs';
import {hash} from '../src/portraits/por05-contract.mjs';
const req={playerId:'p',kind:'current'};
function make(d,player,extra={}){return new PortraitResolver({...d,authenticate:async()=> 'id',authorize:async()=> 'allow',snapshot:async()=>player,neutral:()=>Buffer.from('neutral'),...extra});}
test('R26-01 custom content replacement clears durable error without changing player revision',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-custom-epoch-')));
 try{
  const path=join(root,'portrait.png'),player=Object.freeze({portrait_config:null,portrait_path:'assets/portraits/portrait.png',revision:'fixed'});
  const d=nativeDependencies({bridge:{cacheRoot:join(root,'cache')},customRoot:root,contextFor:async()=>({})});
  const r=make(d,player);
  assert.equal((await r.resolve(req)).body.code,'CUSTOM_MISSING');
  await writeFile(path,'invalid image');
  assert.equal((await r.resolve(req)).body.code,'CUSTOM_INVALID');
  const valid=await sharp({create:{width:64,height:64,channels:4,background:{r:100,g:50,b:20,alpha:1}}}).png().toBuffer();
  await writeFile(path,valid);
  const v=await r.resolve(req);assert.equal(v.body.status,'ready');assert.deepEqual(await readFile(path),valid);assert.equal(player.revision,'fixed');
 }finally{await rm(root,{recursive:true,force:true});}
});
test('R26-04 actual native POR04 publication after HTTP timeout',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-gap26-late-'))),cacheRoot=join(root,'cache');
 const python=process.env.BB_TEST_PYTHON||'python';const bridge=new NativeBridge({cacheRoot,python});
 try{
  const code=`import json
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
g=Generator(Path.cwd().resolve()).generate("human","male",mode="qualification",seed="gap26-late")
assert g["ok"],g
print(json.dumps(g["config"]))`;
  const gen=spawnSync(python,['-c',code],{encoding:'utf8',timeout:120000,maxBuffer:1048576});assert.equal(gen.status,0,gen.stderr);
  const player=Object.freeze({portrait_config:JSON.parse(gen.stdout),portrait_path:null});
  const before=JSON.stringify(player);
  const d=nativeDependencies({bridge,customRoot:root,contextFor:async()=>({}),compositionMode:'qualification'});
  const p={size:128,format:'png',lossless:true,quality:null};
  const known=await d.inspect(player,p);assert.ok(known.associated);assert.equal(known.bytes,undefined);
  let pending;const r=make({...d,inspect:async()=>known,materialize:(...args)=>{pending=d.materialize(...args);return pending;}},player,{resolutionMs:10,totalMs:1000});
  const result=await r.resolve(req);assert.equal(result.body.code,'RESOLUTION_TIMEOUT');assert.ok(pending);
  const v=await pending;assert.ok(v.bytes);
  const disk=join(cacheRoot,'L3',v.renderId.slice(0,2),v.renderId.slice(2,4));
  const envelope=await readFile(join(disk,v.renderId+'.bbcache'));
  assert.equal(envelope.subarray(40,72).toString('hex'),hash(v.bytes));assert.deepEqual(envelope.subarray(72),v.bytes);
  assert.ok(!(await readdir(disk)).some(x=>x.startsWith('.tmp-')));
  assert.deepEqual((await d.inspect(player,p)).bytes,v.bytes);assert.equal(JSON.stringify(player),before);
  console.log('R26-04 late native publication',JSON.stringify({renderId:v.renderId,bytes:v.bytes.length,sha256:hash(v.bytes)}));
 }finally{bridge.close();await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
