import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {Quotas} from '../src/portraits/por05-quotas.mjs';
import {customVariant,readCustom} from '../src/portraits/por05-images.mjs';
const id='11111111-1111-4111-8111-111111111111',path='/api/v1/players/'+id+'/portrait',p={size:128,format:'png',lossless:true,quality:null};
test('R25-08 actual local Studio session, origin boundary and private routes',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-studio-security-')));const old=process.env.BB_PORTRAIT_CACHE_ROOT;process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'cache');
 let web,reads=0;
 try{
 const db={check:async()=>({database:'bb_test',role:'bb_test'}),query:async(sql,args)=>{reads++;assert.match(sql,/^SELECT /);assert.equal(args[0],id);return {rows:[{id,portrait_config:null,portrait_path:null}]};},close:async()=>{}};
 web=await startDataStudio({port:0,db});
 const get=(route,headers={})=>fetch(new URL(route,web.url),{headers});
 const cfg=await get('/api/config');assert.equal(cfg.status,200);assert.equal(cfg.headers.get('cache-control'),'no-store');const {token}=await cfg.json();assert.match(token,/^[a-f0-9]{64}$/);
 const denied=await get(path);assert.equal(denied.status,401);assert.equal((await denied.json()).code,'AUTH_REQUIRED');assert.equal(reads,0);
 const foreign=await get(path,{'x-bb-token':token,origin:'https://example.test'});assert.equal(foreign.status,403);assert.equal(foreign.headers.get('access-control-allow-origin'),null);await foreign.arrayBuffer();assert.equal(reads,0);
 for(const route of ['/assets/portraits/private.png','/src/portraits/n01/manifest.json','/docs/architecture/por01/bundle/private.json','/api/image-files/portraits/private.png/preview','/L3/aa/bb/private.bbcache']){
  const v=await get(route,{'x-bb-token':token});assert.equal(v.status,404,route);await v.arrayBuffer();
 }
 assert.equal(reads,0);
 const ok=await get(path+'/metadata',{'x-bb-token':token,origin:new URL(web.url).origin});assert.equal(ok.status,200);assert.equal((await ok.json()).code,'NO_PORTRAIT');assert.equal(reads,1);
 }finally{if(web)await web.close();if(old===undefined)delete process.env.BB_PORTRAIT_CACHE_ROOT;else process.env.BB_PORTRAIT_CACHE_ROOT=old;await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
test('R25-08 default quotas and valid cached access during costly saturation',async()=>{
 let time=0;const q=new Quotas({now:()=>time});
 for(let i=0;i<600;i++)assert.ok(q.take('general','general'));assert.equal(q.take('general','general'),null);
 for(let i=0;i<120;i++)assert.ok(q.take('metadata','metadata'));assert.equal(q.take('metadata','metadata'),null);
 for(let i=0;i<60;i++)q.take('costly','costly')();assert.equal(q.take('costly','costly'),null);
 const releases=Array.from({length:4},()=>q.take('parallel','costly'));assert.ok(releases.every(Boolean));assert.equal(q.take('parallel','costly'),null);
 const r=new PortraitResolver({quotas:q,now:()=>time,authenticate:async()=> 'parallel',authorize:async()=> 'allow',snapshot:async()=>({portrait_config:{},portrait_path:null}),inspect:async()=>({bytes:Buffer.from('cached'),renderId:'a'.repeat(64)}),materialize:async()=>{throw Error('must not compose');},neutral:()=>Buffer.from('neutral')});
 assert.equal((await r.resolve({playerId:id,kind:'current'})).body.status,'ready');
 releases.forEach(fn=>fn());time=60000;assert.ok(q.take('general','general'));assert.ok(q.take('metadata','metadata'));assert.ok(q.take('costly','costly'));
});
function crc32(data){let c=0xffffffff;for(const byte of data){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
test('R25-08 source bounds, animation container and private metadata removal',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-source-security-')));
 try{
 const image=sharp({create:{width:32,height:16,channels:3,background:'red'}});
 const jpeg=await image.clone().withMetadata({exif:{IFD0:{Artist:'private-fixture'}}}).jpeg().toBuffer();
 assert.ok((await sharp(jpeg).metadata()).exif);
 const rendered=await customVariant(jpeg,p);const meta=await sharp(rendered.bytes).metadata();assert.equal(meta.exif,undefined);assert.equal(meta.xmp,undefined);
 const png=await image.clone().png().toBuffer();
 const chunk=Buffer.alloc(20);chunk.writeUInt32BE(8,0);chunk.write('acTL',4);chunk.writeUInt32BE(2,8);chunk.writeUInt32BE(0,12);chunk.writeUInt32BE(crc32(chunk.subarray(4,16)),16);
 const apng=Buffer.concat([png.subarray(0,33),chunk,png.subarray(33)]);
 await assert.rejects(customVariant(apng,p),{code:'CUSTOM_INVALID'});
 const tooWide=await sharp({create:{width:4097,height:1,channels:3,background:'red'}}).png().toBuffer();
 await assert.rejects(customVariant(tooWide,p),{code:'CUSTOM_INVALID'});
 const oversized=Buffer.alloc(20*1024*1024+1);await writeFile(join(root,'large.png'),oversized);
 await assert.rejects(readCustom(root,'assets/portraits/large.png'),{code:'CUSTOM_INVALID'});
 assert.deepEqual(await readFile(join(root,'large.png')),oversized);
 }finally{await rm(root,{recursive:true,force:true});}
});
