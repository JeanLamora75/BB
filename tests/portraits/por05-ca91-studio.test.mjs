import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {createStudioPortraitService} from '../../src/portraits/por05-studio.mjs';
import {NativeBridge} from '../../src/portraits/por05-native.mjs';
const id='11111111-1111-4111-8111-111111111111';
test('CA91 Studio HTTP automatic configuration, native cache and stopped Python bridge',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-studio-ca91-')));
 const cacheRoot=join(root,'cache');
 const python=process.env.BB_TEST_PYTHON||'python';
 const old=Object.fromEntries(['BB_PORTRAIT_PYTHON','BB_PORTRAIT_RESOURCE_EPOCH','BB_PORTRAIT_ASSOCIATION_SECRET'].map(k=>[k,process.env[k]]));
 process.env.BB_PORTRAIT_PYTHON=python;delete process.env.BB_PORTRAIT_RESOURCE_EPOCH;delete process.env.BB_PORTRAIT_ASSOCIATION_SECRET;
 let service,server;const originalCall=NativeBridge.prototype.call;let bridgeCalls=0,offline=false;
 try{
  const code=`import json
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por03.composer import Composer
from scripts.portraits.v2.por04_cache import DiskCache, PortraitCache
import sys
g=Generator(Path.cwd().resolve()).generate("human","male",mode="qualification",seed="por05-ca91-studio")
assert g["ok"],g
root=Path.cwd().resolve()
cache=PortraitCache(DiskCache(Path(sys.argv[1]),root),Composer(root))
cache.render({"config":g["config"],"mode":"qualification","context":{}},128,"png","lossless")
print(json.dumps(g["config"]))`;
  const gen=spawnSync(python,['-c',code,cacheRoot],{encoding:'utf8',timeout:120000,maxBuffer:1048576});
  assert.equal(gen.status,0,gen.stderr||String(gen.error));const config=JSON.parse(gen.stdout);
  const player=Object.freeze({id,portrait_config:config,portrait_path:null});
  const db={query:async(sql,args)=>{assert.match(sql,/^SELECT /);assert.equal(args[0],id);return {rows:[player]};}};
  const matches=token=>token==='test-token';
  NativeBridge.prototype.call=function(packet){bridgeCalls++;if(offline){this.close();}return originalCall.call(this,packet);};
  async function start(){
   service=await createStudioPortraitService({db,matches,cacheRoot,compositionMode:'qualification'});
   server=createServer(async(req,res)=>{try{if(!await service.handle(req,res,new URL(req.url,'http://localhost'))){res.writeHead(404);res.end();}}catch(e){res.writeHead(500);res.end(String(e));}});
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
   return 'http://127.0.0.1:'+server.address().port+'/api/v1/players/'+id+'/portrait';
  }
  async function stop(){service?.close();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));server=null;}service=null;}
  const headers={'x-bb-token':'test-token'};
  let url=await start();
  const first=await fetch(url,{headers});assert.equal(first.status,200);assert.equal(first.headers.get('x-bb-portrait-status'),'ready',first.headers.get('x-bb-portrait-code')||'missing status');
  const bytes=Buffer.from(await first.arrayBuffer()),etag=first.headers.get('etag');assert.ok(etag);assert.ok(bridgeCalls>0);
  const secret=await readFile(join(cacheRoot,'.bb-por05-association-secret-v1'));
  const index=JSON.parse(await readFile(join(cacheRoot,'.bb-por05-associations-v1.json'),'utf8'));
  const key=JSON.parse(index.payload)[0][1].renderId;
  assert.deepEqual((await readFile(join(cacheRoot,'L3',key.slice(0,2),key.slice(2,4),key+'.bbcache'))).subarray(72),bytes);
  await stop();offline=true;const before=bridgeCalls;url=await start();
  const denied=await fetch(url);assert.equal(denied.status,401);
  const second=await fetch(url,{headers});assert.equal(second.status,200);assert.equal(second.headers.get('x-bb-portrait-status'),'ready',second.headers.get('x-bb-portrait-code')||'missing status');assert.equal(second.headers.get('etag'),etag);assert.deepEqual(Buffer.from(await second.arrayBuffer()),bytes);assert.equal(bridgeCalls,before);
  assert.deepEqual(await readFile(join(cacheRoot,'.bb-por05-association-secret-v1')),secret);
  const immutable=await fetch(url+'/renders/'+key,{headers});assert.equal(immutable.status,200);assert.deepEqual(Buffer.from(await immutable.arrayBuffer()),bytes);assert.equal(bridgeCalls,before);
  console.log('CA91 native HTTP evidence',JSON.stringify({renderId:key,bytes:bytes.length,etag,bridgeCallsDuringOutage:bridgeCalls-before}));
 }finally{NativeBridge.prototype.call=originalCall;service?.close();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}for(const [k,v] of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}await rm(root,{recursive:true,force:true});}
});
