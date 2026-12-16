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

test('private binary staging rejects paths and tampered bytes, cleans up only its own files',async t=>{
 const {store}=await setup(t,async()=>{throw Error('unexpected render');});
 const p=player(),f=await fixture(p),stage=await store.createStage(),name='a'.repeat(32)+'.png';
 await assert.rejects(stage.read('../master.png'),/INVALID_MASTER/);
 await writeFile(join(stage.path,name),f.png);
 const bytes=await stage.read(name);
 await store.put(p,{ok:true,verification:f.result.verification,pngBytes:bytes},f.proof);
 assert.equal(await store.verify(p,f.proof),true);
 await assert.rejects(stage.read(name));
 const corrupted=Buffer.from(bytes);corrupted[corrupted.length-1]^=1;
 await assert.rejects(store.put(p,{ok:true,verification:f.result.verification,pngBytes:corrupted},f.proof),/INVALID_MASTER/);
 await stage.close();
 await assert.rejects(readFile(join(stage.path,name)));
 assert.equal(await store.verify(p,f.proof),true);
});

test('bulk generation preserves the four identities and excludes invalid or unhomologated portraits',async t=>{
 const {store}=await setup(t,async()=>{throw Error('unexpected render');});
 const {generateStoredR2Batch}=await import('../../src/data-studio/services/player-generation-r2.mjs');
 const morphology={height_cm:{min:170,mean:180,max:190},weight_kg:{min:70,mean:80,max:90}};
 const calls=[];
 let corrupt=false;
 const worker={async request(payload,action){
  const r=JSON.parse(payload);assert.equal(action,'generate-master-batch');assert.equal(r.gender,'male');calls.push(r);
  const items=[];
  for(let i=0;i<r.count;i++){
   const p=player();p.race_id=r.race;p.portrait_config.identity.speciesId=r.race;p.portrait_config.generation.seed=randomUUID();
   const f=await fixture(p),name=randomBytes(16).toString('hex')+'.png';
   const png=Buffer.from(f.png);if(corrupt&&i===0)png[png.length-1]^=1;
   await writeFile(join(r.stage,name),png);
   items.push({ok:true,config:p.portrait_config,file:name,verification:f.result.verification});
  }
  return {ok:true,items};
 }};
 for(const race of ['human','orc','elf','dwarf']){
  const snapshot={race:{id:race,morphology:{male:morphology,female:morphology}},names:{firstNames:{male:['A'],female:['B']},lastNames:['C']},profiles:[{id:'p',position:'lineman',ma:5,st:3,ag:3,av:8,cost:50,skills:[]}],destinations:['d'],revision:'rev',graphics:{male:{allowed:true,provenance:player().portrait_config.provenance},female:{allowed:false,status:'candidate'}}};
  const before=calls.length;
  const batch=await generateStoredR2Batch(snapshot,{race,position:'lineman',quantity:20,malePercent:50},{limit:100,store,worker});
  assert.equal(batch.players.length,10);assert.equal(batch.diagnostics.length,10);assert.ok(batch.players.every(p=>p.race_id===race&&p.gender==='male'));
  assert.deepEqual(calls.slice(before).map(r=>r.count),[8,2]);
  for(const p of batch.players)assert.equal(await store.verify(p,batch.compositions[p.id]),true);
  corrupt=true;
  const bad=await generateStoredR2Batch(snapshot,{race,position:'lineman',quantity:2,malePercent:100},{limit:100,store,worker});
  assert.equal(bad.players.length,1);assert.equal(bad.diagnostics.length,1);
  corrupt=false;
 }
});

test('persistent worker reuses the process and recreates only a failed child',async()=>{
 const {createReusablePortraitGenerationSession}=await import('../../src/data-studio/services/portrait-generation.mjs');
 let starts=0,stops=0,current;
 const session=createReusablePortraitGenerationSession(()=>{
  const id=++starts;
  current={closed:false,request:async()=>id,close(){this.closed=true;stops++;}};
  return current;
 });
 assert.equal(await session.request('{}','one'),1);
 assert.equal(await session.request('{}','two'),1);
 current.close();
 assert.equal(await session.request('{}','three'),2);
 session.close();assert.equal(starts,2);assert.equal(stops,2);
 await assert.rejects(session.request('{}','four'),/UNAVAILABLE/);
});
