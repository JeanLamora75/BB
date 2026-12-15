import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,writeFile,mkdir,link,symlink,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import sharp from 'sharp';
import {readCustom,customVariant} from '../src/portraits/por05-images.mjs';
import {nativeDependencies} from '../src/portraits/por05-native.mjs';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {portraitHandler} from '../src/portraits/por05-http.mjs';
import {hash,profileKey} from '../src/portraits/por05-contract.mjs';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333';
const url=id=>'/api/v1/players/'+id+'/portrait';
const png=background=>sharp({create:{width:80,height:40,channels:3,background}}).png().toBuffer();
test('R25-05 permanent source boundary rejects traversal, external paths, hardlinks and junctions',async()=>{
 const tmp=await realpath(await mkdtemp(join(tmpdir(),'bb-custom-path-')));
 try{
 const root=join(tmp,'originals'),outside=join(tmp,'outside');await mkdir(root);await mkdir(outside);
 const original=await png('red');await writeFile(join(root,'valid.png'),original);await writeFile(join(outside,'secret.png'),original);
 assert.deepEqual(await readCustom(root,'assets/portraits/valid.png'),original);
 for(const path of ['https://example.test/a.png','assets/portraits/../outside/secret.png','assets/portraits/%2e%2e/a.png','assets/portraits/cache/a.png','assets/portraits/C:/a.png','assets/portraits/a\\b.png','assets/portraits/'+ 'x'.repeat(501)+'.png'])await assert.rejects(readCustom(root,path),{code:'CUSTOM_INVALID'});
 await link(join(outside,'secret.png'),join(root,'hard.png'));
 await assert.rejects(readCustom(root,'assets/portraits/hard.png'),{code:'CUSTOM_INVALID'});
 await symlink(outside,join(root,'escape'),process.platform==='win32'?'junction':'dir');
 await assert.rejects(readCustom(root,'assets/portraits/escape/secret.png'),{code:'CUSTOM_INVALID'});
 assert.deepEqual(await readFile(join(outside,'secret.png')),original);
 assert.deepEqual(await readFile(join(root,'valid.png')),original);
 }finally{await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
test('R25-07 exact custom immutable reconstruction, association, profile and source changes',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-custom-render-')));let server;
 try{
 const original=await png('red'),other=await png('blue');await writeFile(join(root,'a.png'),original);await writeFile(join(root,'b.png'),other);
 const players={[a]:{portrait_config:null,portrait_path:'assets/portraits/a.png'},[b]:{portrait_config:null,portrait_path:'assets/portraits/b.png'},[c]:{portrait_config:null,portrait_path:'assets/portraits/a.png'}};
 const deps=nativeDependencies({bridge:{cacheRoot:root,call:async()=>{throw Error('Python must not run');}},customRoot:root,contextFor:async()=>({})});
 let allowed=true,reads=0,encodes=0,neutralCalls=0;
 const resolver=new PortraitResolver({...deps,authenticate:async r=>r.request.headers.authorization==='Bearer fixture'?'fixture':null,
 authorize:async(_,id)=>allowed&&id!==c?'allow':'hidden',snapshot:async id=>players[id]??null,
 customSourceFor:async(...args)=>{reads++;return deps.customSourceFor(...args);},
 materialize:async(...args)=>{encodes++;return deps.materialize(...args);},
 neutral:()=>{neutralCalls++;return Buffer.from('neutral');}});
 const handler=portraitHandler(resolver);server=createServer(async(req,res)=>{if(!await handler(req,res,new URL(req.url,'http://localhost'))){res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const get=(path,headers={})=>fetch('http://127.0.0.1:'+server.address().port+path,{headers:{authorization:'Bearer fixture',...headers}});
 const profile={size:128,format:'png',lossless:true,quality:null};
 const expected=await customVariant(original,profile);
 assert.equal(expected.renderId,hash(Buffer.from(JSON.stringify(['custom-v1',hash(original),profileKey(profile),hash(expected.bytes)]))));
 const meta=await get(url(a)+'/metadata');assert.equal(meta.status,200);assert.equal((await meta.json()).status,'not_materialized');assert.equal(encodes,0);
 const current=await get(url(a));assert.equal(current.status,200);const bytes=Buffer.from(await current.arrayBuffer());assert.deepEqual(bytes,expected.bytes);const etag=current.headers.get('etag');
 const endpoint=url(a)+'/renders/'+expected.renderId;
 const immutable=await get(endpoint);assert.equal(immutable.status,200);assert.deepEqual(Buffer.from(await immutable.arrayBuffer()),bytes);assert.equal(immutable.headers.get('etag'),etag);
 const conditional=await get(endpoint,{'if-none-match':etag});assert.equal(conditional.status,304);assert.equal((await conditional.arrayBuffer()).byteLength,0);
 for(const wrong of [url(b)+'/renders/'+expected.renderId,endpoint+'?size=64',url(a)+'/renders/'+'f'.repeat(64)]){const r=await get(wrong);assert.equal(r.status,404);assert.deepEqual(await r.json(),{code:'RENDER_NOT_FOUND'});assert.equal(r.headers.get('etag'),null);}
 let before=[reads,encodes];const denied=await get(url(c)+'/renders/'+expected.renderId,{'if-none-match':etag});assert.equal(denied.status,404);await denied.arrayBuffer();assert.deepEqual([reads,encodes],before);
 allowed=false;before=[reads,encodes];const revoked=await get(endpoint,{'if-none-match':etag});assert.equal(revoked.status,404);await revoked.arrayBuffer();assert.deepEqual([reads,encodes],before);allowed=true;
 assert.deepEqual(await readFile(join(root,'a.png')),original);
 await writeFile(join(root,'a.png'),other);const stale=await get(endpoint);assert.equal(stale.status,404);await stale.arrayBuffer();assert.deepEqual(await readFile(join(root,'a.png')),other);assert.equal(neutralCalls,0);
 console.log('GAP25 custom immutable evidence',JSON.stringify({renderId:expected.renderId,bytes:bytes.length,encodes,neutralCalls}));
 }finally{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
