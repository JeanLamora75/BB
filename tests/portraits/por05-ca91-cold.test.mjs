import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,realpath,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {nativeDependencies,NativeBridge} from '../../src/portraits/por05-native.mjs';
import {profile} from '../../src/portraits/por05-contract.mjs';
const key='a'.repeat(64),revision='b'.repeat(64),secret='c'.repeat(64),epoch='d'.repeat(64);
const p=profile(new URLSearchParams()),player={portrait_config:{revision:1},portrait_path:null};
async function fixture(fn){
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-ca91-cold-')));
 try{
  const code=`from pathlib import Path
import sys, io
from PIL import Image
from scripts.portraits.v2.por04_cache import DiskCache
cache=DiskCache(Path(sys.argv[1]),Path.cwd())
out=io.BytesIO()
Image.new("RGBA",(128,128),(40,60,80,255)).save(out,format="PNG")
cache.put("L3",sys.argv[2],128,"png",out.getvalue())
`;
  const result=spawnSync(process.env.BB_TEST_PYTHON||'python',['-c',code,root,key],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||String(result.error));
  await fn(root);
 }finally{await rm(root,{recursive:true,force:true});}
}
function deps(root,bridge,version=epoch,token=secret){
 return nativeDependencies({bridge,contextFor:async()=>({}),resourceEpochFor:async()=>version,associationSecret:token});
}
async function seed(root){
 const d=deps(root,{cacheRoot:root,call:async()=>({associated:true,renderId:key,revision})});
 await d.inspect(player,p);
}
test('CA91 cold restart reads original L3 with Python unavailable',()=>fixture(async root=>{
 await seed(root);
 const dead=new NativeBridge({cacheRoot:root,python:join(root,'nonexistent-python')});
 try{
  const fresh=deps(root,dead);
  const v=await fresh.inspect(player,p);
  assert.equal(v.associated,true);assert.equal(v.renderId,key);
  assert.deepEqual(v.bytes,(await readFile(join(root,'L3','aa','aa',key+'.bbcache'))).subarray(72));
  assert.equal(dead.child,null);
  assert.equal((await fresh.inspect(player,p,key)).renderId,key);
 }finally{dead.close();}
}));
test('CA91 cold restart rejects changed epoch, secret, configuration and tampered index',()=>fixture(async root=>{
 await seed(root);
 const dead={cacheRoot:root,call:async()=>{throw Error('offline');}};
 await assert.rejects(deps(root,dead,'e'.repeat(64)).inspect(player,p));
 await assert.rejects(deps(root,dead,epoch,'f'.repeat(64)).inspect(player,p));
 await assert.rejects(deps(root,dead).inspect({...player,portrait_config:{revision:2}},p));
 const path=join(root,'.bb-por05-associations-v1.json');
 const envelope=JSON.parse(await readFile(path,'utf8'));
 envelope.mac='0'.repeat(64);await writeFile(path,JSON.stringify(envelope));
 await assert.rejects(deps(root,dead).inspect(player,p));
}));
