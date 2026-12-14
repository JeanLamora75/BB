import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {readL3} from '../../src/portraits/por05-l3.mjs';
import {nativeDependencies,NativeBridge} from '../../src/portraits/por05-native.mjs';
import {PortraitResolver} from '../../src/portraits/por05-resolver.mjs';
import {profile} from '../../src/portraits/por05-contract.mjs';
const key='a'.repeat(64),revision='b'.repeat(64),p=profile(new URLSearchParams()),req={playerId:'p',kind:'current'};
async function fixture(fn){
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-l3-')));
 try{
  const python=process.env.BB_TEST_PYTHON||'python';
  const code=`from pathlib import Path
import sys, io
from PIL import Image
from scripts.portraits.v2.por04_cache import DiskCache
cache=DiskCache(Path(sys.argv[1]),Path.cwd())
out=io.BytesIO()
Image.new("RGBA",(128,128),(40,60,80,255)).save(out,format="PNG")
cache.put("L3",sys.argv[2],128,"png",out.getvalue())
`;
  const result=spawnSync(python,['-c',code,root,key],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||String(result.error));
  await fn(root,join(root,'L3','aa','aa',key+'.bbcache'));
 }finally{await rm(root,{recursive:true,force:true});}
}
test('CA91 native POR04 envelope is delivered without Python after trusted projection',()=>fixture(async(root,file)=>{
 let calls=0,down=false,epoch='deployment1',config={revision:1},allow=true;
 const dead=new NativeBridge({cacheRoot:root,python:join(root,'nonexistent-python')});
 const bridge={cacheRoot:root,call:async()=>{calls++;if(down)return dead.call({});return {associated:true,renderId:key,revision};}};
 const deps=nativeDependencies({bridge,contextFor:async()=>({}),resourceEpochFor:async()=>epoch});
 const r=new PortraitResolver({...deps,authenticate:async()=> 'id',authorize:async()=>allow?'allow':'deny',snapshot:async()=>({portrait_config:config,portrait_path:null}),neutral:()=>Buffer.from('neutral')});
 try{
  await deps.inspect({portrait_config:config},p);
  down=true;
  const cached=await r.resolve(req);
  assert.equal(cached.body.status,'ready');assert.equal(cached.body.fallback,false);assert.equal(cached.body.renderId,key);
  assert.deepEqual(cached.bytes,(await readFile(file)).subarray(72));assert.equal(calls,1);
  const immutable=await r.resolve({...req,kind:'render',renderId:key});assert.equal(immutable.body.status,'ready');assert.equal(calls,1);
  allow=false;assert.equal((await r.resolve(req)).http,403);assert.equal(calls,1);allow=true;
  const foreign=await r.resolve({...req,kind:'render',renderId:'c'.repeat(64)});assert.equal(foreign.http,404);assert.equal(foreign.bytes,undefined);
  epoch='deployment2';const invalidated=await r.resolve(req);assert.equal(invalidated.body.fallback,true);
  epoch='deployment1';config={revision:2};assert.equal((await r.resolve(req)).body.fallback,true);
 }finally{dead.close();}
}));
test('CA91 corrupt envelope, wrong profile and missing file are rejected',()=>fixture(async(root,file)=>{
 const original=await readFile(file);assert.ok(await readL3(root,key,p));
 assert.equal(await readL3(root,key,{...p,size:64}),null);
 for(const offset of [0,8,40,72]){
  const damaged=Buffer.from(original);damaged[offset]^=255;await writeFile(file,damaged);assert.equal(await readL3(root,key,p),null);
 }
 await rm(file);assert.equal(await readL3(root,key,p),null);
}));
test('CA91 no trusted epoch means no offline association',()=>fixture(async(root)=>{
 let calls=0;const deps=nativeDependencies({bridge:{cacheRoot:root,call:async()=>{calls++;if(calls>1)throw Error('offline');return {associated:true,renderId:key,revision};}},contextFor:async()=>({})});
 const player={portrait_config:{}};
 await deps.inspect(player,p);await assert.rejects(deps.inspect(player,p));assert.equal(calls,2);
}));
