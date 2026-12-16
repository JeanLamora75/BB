import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,randomBytes} from 'node:crypto';
import sharp from 'sharp';
import {createStudioPortraitStore,studioPortraitKey} from '../../src/portraits/studio-portrait-store.mjs';
import {hash,profile} from '../../src/portraits/por05-contract.mjs';
import {PortraitResolver} from '../../src/portraits/por05-resolver.mjs';

const p512=profile(new URLSearchParams('size=512&format=png'));
const p128=profile(new URLSearchParams('size=128&format=png'));
const player=()=>({id:randomUUID(),race_id:'human',gender:'male',portrait_path:null,portrait_config:{generation:{mode:'production'},identity:{speciesId:'human',gender:'male',appearanceRevision:1},provenance:{catalogueSha256:'c'.repeat(64),resourceManifestSha256:'d'.repeat(64)}}});
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const fixture=async p=>{
 const pixels=Buffer.alloc(512*512*4);for(let i=0;i<pixels.length;i+=4){pixels[i]=10;pixels[i+1]=20;pixels[i+2]=30;pixels[i+3]=255;}
 const png=await sharp(pixels,{raw:{width:512,height:512,channels:4}}).png().toBuffer();
 const verification={width:512,height:512,mode:'RGBA',alphaStatus:'PASS',pngSha256:hash(png),pixelSha256:hash(pixels),provenance:p.portrait_config.provenance};
 const proof={...verification,configSha256:hash(Buffer.from(JSON.stringify(canonical(p.portrait_config))))};
 return {png,result:{ok:true,png:png.toString('base64'),verification},proof};
};
async function setup(t,compose){
 const cacheRoot=await mkdtemp(join(await realpath(tmpdir()),'studio-master-test-')),secret=randomBytes(32).toString('hex');
 t.after(()=>rm(cacheRoot,{recursive:true,force:true}));
 const options={cacheRoot,secret,compose};const store=await createStudioPortraitStore(options);t.after(()=>store.close());
 return {cacheRoot,options,store};
}
test('eight generated PNG masters remain identical and are served without Python',async t=>{
 let renders=0;
 const {options,store}=await setup(t,async p=>{renders++;return (await fixture(p)).result;});
 const players=Array.from({length:8},player);
 const originals=structuredClone(players);
 for(const p of players){const f=await fixture(p);await store.put(p,f.result,f.proof);assert.equal(await store.verify(p,f.proof),true);assert.deepEqual((await store.variant(await store.read(p),p512)).bytes,f.png);}
 store.close();
 const restarted=await createStudioPortraitStore(options);t.after(()=>restarted.close());
 const resolver=new PortraitResolver({
  authenticate:async r=>r.token==='test'?'admin':null,authorize:async()=> 'allow',snapshot:async id=>players.find(p=>p.id===id),
  inspect:async(p,pr,rid)=>{const m=await restarted.read(p);if(!m)return {associated:false};const v=await restarted.variant(m,pr);return rid&&rid!==v.renderId?{associated:false}:v;},
  materialize:async(p,pr)=>restarted.variant(await restarted.restore(p),pr),neutral:async()=>Buffer.from('neutral')
 });
 const request=(p,more={})=>({kind:'current',playerId:p.id,params:new URLSearchParams('size=128&format=png'),token:'test',...more});
 const start=performance.now();
 const replies=await Promise.all(players.map(p=>resolver.resolve(request(p))));
 for(let i=0;i<replies.length;i++){
  const r=replies[i];assert.equal(r.http,200);assert.equal(r.body.code,'OK_PROCEDURAL');assert.equal((await sharp(r.bytes).metadata()).width,128);
  const immutable=await resolver.resolve(request(players[i],{kind:'render',renderId:r.body.renderId}));assert.deepEqual(immutable.bytes,r.bytes);
  const wrong=await resolver.resolve(request(players[(i+1)%8],{kind:'render',renderId:r.body.renderId}));assert.equal(wrong.http,404);
  const unchanged=await resolver.resolve(request(players[i],{ifNoneMatch:r.etag}));assert.equal(unchanged.http,304);
 }
 assert.equal((await resolver.resolve(request(players[0],{token:'invalid'}))).http,401);
 assert.equal(renders,0);assert.deepEqual(players,originals);
 t.diagnostic('8 thumbnail reads plus immutable and conditional requests: '+Math.round(performance.now()-start)+' ms (synthetic PNG, not Windows)');
});
test('existing configurations restore once, concurrent calls coalesce, cache survives restart',async t=>{
 let renders=0;const {options,store}=await setup(t,async p=>{renders++;return (await fixture(p)).result;});const p=player(),before=structuredClone(p);
 const result=await Promise.all(Array.from({length:8},()=>store.restore(p)));
 assert.equal(renders,1);assert.ok(result.every(v=>v.pngHash===result[0].pngHash));assert.deepEqual(p,before);
 store.close();const restarted=await createStudioPortraitStore(options);t.after(()=>restarted.close());
 const master=await restarted.restore(p);assert.equal(renders,1);assert.equal(master.pngHash,result[0].pngHash);
 assert.equal((await sharp((await restarted.variant(master,p128)).bytes).metadata()).height,128);
 const changed=structuredClone(p);changed.portrait_config.generation.seed='other';assert.equal(await restarted.read(changed),null);
});
test('tampering or a mismatched player/configuration/proof cannot serve a PNG',async t=>{
 let renders=0;const {cacheRoot,store}=await setup(t,async p=>{renders++;return (await fixture(p)).result;});const p=player(),f=await fixture(p);
 await assert.rejects(store.put(p,f.result,{...f.proof,configSha256:'0'.repeat(64)}),/INVALID_MASTER/);
 await assert.rejects(store.put(p,{...f.result,verification:{...f.result.verification,pixelSha256:'0'.repeat(64)}}),/INVALID_MASTER/);
 await store.put(p,f.result,f.proof);
 const path=join(cacheRoot,'studio-png-v1',studioPortraitKey(p)+'.bbpng'),data=await readFile(path);data[data.length-1]^=1;await writeFile(path,data);
 assert.equal(await store.read(p),null);assert.equal(await store.verify(p,f.proof),false);
 await store.restore(p);assert.equal(renders,1);assert.equal(await store.verify(p,f.proof),true);
 assert.equal(await store.read(player()),null);
 assert.throws(()=>studioPortraitKey({...p,portrait_path:'assets/portraits/custom.png'}),/INVALID_CONFIG/);
 assert.throws(()=>studioPortraitKey({...p,gender:'female'}),/INVALID_CONFIG/);
});
