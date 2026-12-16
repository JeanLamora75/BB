import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import sharp from 'sharp';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {portraitHandler} from '../src/portraits/por05-http.mjs';
import {NativeBridge,nativeDependencies} from '../src/portraits/por05-native.mjs';
import {prepareNeutral} from '../src/portraits/por05-images.mjs';
import {profiles,hash} from '../src/portraits/por05-contract.mjs';
const id='11111111-1111-4111-8111-111111111111',hidden='22222222-2222-4222-8222-222222222222',missing='33333333-3333-4333-8333-333333333333';
const urlFor=id=>'/api/v1/players/'+id+'/portrait';
async function serve(resolver,run){
 const handle=portraitHandler(resolver);
 const server=createServer(async(req,res)=>{if(!await handle(req,res,new URL(req.url,'http://localhost'))){res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{await run((path,options={})=>fetch('http://127.0.0.1:'+server.address().port+path,options));}
 finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
}
const auth={authorization:'Bearer fixture'};
test('R25-01 and R25-06 real HTTP native variants, three endpoints, defaults and headers',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-gap25-http-'))),cacheRoot=join(root,'cache');
 const python=process.env.BB_TEST_PYTHON||'python';const bridge=new NativeBridge({cacheRoot,python});
 try{
  // POR04 already qualified composition and all encoders. Prepopulate native variants
  // outside HTTP so this campaign measures only the new transport boundary.
  const code=`import json,sys
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por03.composer import Composer
from scripts.portraits.v2.por04_cache import DiskCache,PortraitCache
root=Path.cwd().resolve()
g=Generator(root).generate("human","male",mode="qualification",seed="gap25-http")
assert g["ok"],g
cache=PortraitCache(DiskCache(Path(sys.argv[1]),root),Composer(root))
request={"config":g["config"],"context":{},"mode":"qualification"}
variants={}
for size in (64,128,256,512):
 for fmt,profile in (("png","lossless"),("webp","lossless"),("webp","Q85"),("webp","Q75")):
  v=cache.render(request,size,fmt,profile)
  variants[f"{size}:{fmt}:{profile}"]=v["renderHash"]
print(json.dumps({"config":g["config"],"variants":variants}))`;
  const gen=spawnSync(python,['-c',code,cacheRoot],{encoding:'utf8',timeout:120000,maxBuffer:1048576});
  assert.equal(gen.status,0,gen.stderr||String(gen.error));const fixture=JSON.parse(gen.stdout);
  const player=Object.freeze({id,portrait_config:fixture.config,portrait_path:null});
  const deps=nativeDependencies({bridge,customRoot:root,contextFor:async()=>({}),compositionMode:'qualification'});
  let materializations=0,inspections=0,allowed=true;
  const resolver=new PortraitResolver({...deps,authenticate:async r=>r.request.headers.authorization===auth.authorization?'fixture':null,
   authorize:async(identity,playerId)=>!allowed||playerId===hidden?'hidden':'allow',
   snapshot:async playerId=>playerId===id?player:null,neutral:await prepareNeutral(),
   inspect:async(...a)=>{inspections++;return deps.inspect(...a);},
   materialize:async(...a)=>{materializations++;return deps.materialize(...a);}});
  await serve(resolver,async get=>{
   const base=urlFor(id),seen=new Map();
   for(const p of profiles()){
    const q=new URLSearchParams({size:String(p.size),format:p.format});
    if(p.format==='webp'){q.set('lossless',String(p.lossless));if(!p.lossless)q.set('quality',String(p.quality));}
    const suffix='?'+q.toString(),key=[p.size,p.format,p.lossless?'lossless':'Q'+p.quality].join(':');
    const current=await get(base+suffix,{headers:auth});
    assert.equal(current.status,200);assert.equal(current.headers.get('x-bb-portrait-status'),'ready',current.headers.get('x-bb-portrait-code'));
    assert.equal(current.headers.get('content-type'),'image/'+p.format);
    assert.equal(current.headers.get('x-content-type-options'),'nosniff');
    assert.equal(current.headers.get('cache-control'),'private, no-cache');
    const bytes=Buffer.from(await current.arrayBuffer()),m=await sharp(bytes).metadata();
    assert.equal(m.width,p.size);assert.equal(m.height,p.size);assert.equal(m.format,p.format);
    assert.equal(Number(current.headers.get('content-length')),bytes.length);
    assert.equal(current.headers.get('etag'),'"'+hash(bytes)+'"');
    const metadata=await get(base+'/metadata'+suffix,{headers:auth});
    assert.equal(metadata.status,200);assert.equal(metadata.headers.get('cache-control'),'no-store');assert.equal(metadata.headers.get('etag'),null);
    const logical=await metadata.json();assert.equal(logical.contractVersion,1);assert.deepEqual(logical.profile,p);assert.equal(logical.renderId,fixture.variants[key]);assert.equal(logical.sourceMode,'procedural');assert.equal(logical.resolvedMode,'procedural');
    const immutable=await get(base+'/renders/'+logical.renderId+suffix,{headers:auth});
    assert.equal(immutable.status,200);assert.equal(immutable.headers.get('etag'),current.headers.get('etag'));
    assert.deepEqual(Buffer.from(await immutable.arrayBuffer()),bytes);
    seen.set(key,hash(bytes));
   }
   for(const [suffix,key] of [['','128:png:lossless'],['?format=webp','128:webp:lossless'],['?format=webp&lossless=false','128:webp:Q85']]){
    const v=await get(base+suffix,{headers:auth});assert.equal(v.status,200);assert.equal(hash(Buffer.from(await v.arrayBuffer())),seen.get(key));
   }
   assert.equal(materializations,0);
   const before=inspections;
   const bad=await get(base+'?format=webp&quality=85',{headers:auth});assert.equal(bad.status,400);assert.equal((await bad.json()).code,'INVALID_PROFILE');assert.equal(bad.headers.get('cache-control'),'no-store');assert.equal(inspections,before);
   const unknown=await get(base+'/renders/'+'f'.repeat(64),{headers:auth});assert.equal(unknown.status,404);assert.equal((await unknown.json()).code,'RENDER_NOT_FOUND');
   const current=await get(base,{headers:auth});const etag=current.headers.get('etag');await current.arrayBuffer();
   const conditional=await get(base,{headers:{...auth,'if-none-match':etag}});assert.equal(conditional.status,304);assert.equal((await conditional.arrayBuffer()).byteLength,0);
   const protectedResponse=await get(urlFor(hidden),{headers:auth}),missingResponse=await get(urlFor(missing),{headers:auth});
   assert.equal(protectedResponse.status,404);assert.equal(missingResponse.status,404);assert.deepEqual(await protectedResponse.json(),await missingResponse.json());
   for(const h of ['content-type','cache-control','etag','x-bb-portrait-code','x-bb-portrait-source','x-bb-portrait-status','x-content-type-options'])assert.equal(protectedResponse.headers.get(h),missingResponse.headers.get(h));
   allowed=false;const revoked=await get(base,{headers:{...auth,'if-none-match':etag}});assert.equal(revoked.status,404);assert.equal(revoked.headers.get('etag'),null);
   console.log('GAP25 HTTP native evidence',JSON.stringify({profiles:seen.size,materializations,threeEndpoints:true,defaults:true,conditional:true}));
  });
 }finally{bridge.close();await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
test('R25-01 unexpected resolver error is sanitized HTTP JSON; unsupported method advertises GET',async()=>{
 await serve({resolve:async()=>{throw Error('private/path/token');}},async get=>{
  const v=await get(urlFor(id));assert.equal(v.status,500);assert.equal(v.headers.get('content-type'),'application/json; charset=utf-8');assert.equal(v.headers.get('cache-control'),'no-store');assert.deepEqual(await v.json(),{code:'INTERNAL_ERROR'});
  const method=await get(urlFor(id),{method:'POST'});assert.equal(method.status,405);assert.equal(method.headers.get('allow'),'GET');
 });
});
