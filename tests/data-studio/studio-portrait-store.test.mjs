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

test('pool schedules parallel jobs, keeps warm workers, rechecks every resident cache and closes them',async()=>{
 const {createPortraitGenerationPool,portraitPoolSize}=await import('../../src/data-studio/services/portrait-generation.mjs');
 assert.equal(portraitPoolSize(1,16*1024**3),1);
 assert.equal(portraitPoolSize(12,16*1024**3),4);
 assert.equal(portraitPoolSize(12,4*1024**3),2);
 let starts=0,stops=0,active=0,peak=0,wrong=false,failWorker=false;
 const refs=[];
 const pool=createPortraitGenerationPool({size:4,factory:()=>{
  const id=++starts;
  return {async request(payload,action){
   if(action==='catalogue-reference'){
    refs.push(id);
    return {ok:true,provenance:{id:wrong&&id===2?'wrong':'same'}};
   }
   active++;peak=Math.max(peak,active);
   try{
    await new Promise(resolve=>setTimeout(resolve,15));
    if(failWorker&&id===2)throw Error('worker fault');
    return {ok:true,id};
   }finally{active--;}
  },close(){stops++;}};
 }});
 const ref=JSON.stringify({gender:'male'});
 await pool.request(ref,'catalogue-reference');
 assert.equal(starts,1);
 const results=await Promise.all(Array.from({length:4},()=>pool.request('{}','generate-master-batch')));
 assert.equal(new Set(results.map(r=>r.id)).size,4);assert.equal(peak,4);assert.equal(starts,4);
 await pool.request(ref,'catalogue-reference');
 assert.deepEqual(refs,[1,1,2,3,4]);
 const warm=await Promise.all(Array.from({length:4},()=>pool.request('{}','generate-master-batch')));
 assert.equal(new Set(warm.map(r=>r.id)).size,4);assert.equal(starts,4);
 wrong=true;await assert.rejects(pool.request(ref,'catalogue-reference'),/GRAPHIC_REFERENCE_CHANGED/);
 wrong=false;failWorker=true;
 const failed=await Promise.allSettled(Array.from({length:4},()=>pool.request('{}','generate-master-batch')));
 assert.equal(failed.filter(r=>r.status==='rejected').length,1);
 assert.equal(failed.filter(r=>r.status==='fulfilled').length,3);
 pool.close();assert.equal(stops,4);
 await assert.rejects(pool.request('{}','generate-master-batch'),/UNAVAILABLE/);
});

test('32-player window overlaps composition with bounded PNG verification and preserves exact associations',async t=>{
 const {store}=await setup(t,async()=>{throw Error('no restore expected');});
 const {generateStoredR2Batch}=await import('../../src/data-studio/services/player-generation-r2.mjs');
 const {createPortraitGenerationPool}=await import('../../src/data-studio/services/portrait-generation.mjs');
 const morphology={height_cm:{min:170,mean:180,max:190},weight_kg:{min:70,mean:80,max:90}};
 const snapshot={race:{id:'human',morphology:{male:morphology,female:morphology}},names:{firstNames:{male:['A'],female:['B']},lastNames:['C']},profiles:[{id:'p',position:'lineman',ma:5,st:3,ag:3,av:8,cost:50,skills:[]}],destinations:['d'],revision:'rev',graphics:{male:{allowed:true,provenance:player().portrait_config.provenance},female:{allowed:false,status:'candidate'}}};
 const f=await fixture(player());
 let starts=0,compositionActive=0,compositionPeak=0,ioActive=0,ioPeak=0,overlap=false,calls=0,failCall=0;
 const pool=createPortraitGenerationPool({size:4,factory:()=>{
  const id=++starts;
  return {async request(payload){
   const r=JSON.parse(payload);
   const callNumber=++calls;compositionActive++;compositionPeak=Math.max(compositionPeak,compositionActive);
   try{
    await new Promise(resolve=>setTimeout(resolve,id*8));
    if(callNumber===failCall)throw Object.assign(Error("worker failed"),{code:"PORTRAIT_GENERATOR_UNAVAILABLE"});
    const items=[];
    for(let i=0;i<r.count;i++){
     const p=player();p.portrait_config.generation.seed=callNumber+":"+i+":"+randomUUID();
     const name=randomBytes(16).toString('hex')+'.png';
     await writeFile(join(r.stage,name),f.png);
     items.push({ok:true,config:p.portrait_config,file:name,verification:f.result.verification});
    }
    return {ok:true,items};
   }finally{compositionActive--;}
  },close(){}};
 }});
 t.after(()=>pool.close());
 const wrapped={...store,async put(...args){
  ioActive++;ioPeak=Math.max(ioPeak,ioActive);if(compositionActive)overlap=true;
  try{await new Promise(resolve=>setTimeout(resolve,4));return await store.put(...args);}
  finally{ioActive--;}
 }};
 const timings=[];
 for(const quantity of [1,10,50,100]){
  const start=performance.now();
  const batch=await generateStoredR2Batch(snapshot,{race:'human',position:'lineman',quantity,malePercent:100},{limit:100,store:wrapped,worker:pool});
  timings.push({quantity,elapsedMs:Math.round(performance.now()-start)});
  assert.equal(batch.players.length,quantity);assert.equal(batch.diagnostics.length,0);
  assert.equal(new Set(batch.players.map(p=>p.id)).size,quantity);
  assert.equal(new Set(batch.players.map(p=>p.portrait_config.generation.seed)).size,quantity);
  for(const p of batch.players)assert.equal(await store.verify(p,batch.compositions[p.id]),true);
 }
 assert.equal(calls,1+2+7+13);assert.equal(starts,4);
 assert.equal(compositionPeak,4);assert.equal(ioPeak,4);assert.equal(overlap,true);
 const previous=calls;failCall=previous+2;
 const partial=await generateStoredR2Batch(snapshot,{race:'human',position:'lineman',quantity:32,malePercent:100},{limit:100,store:wrapped,worker:pool});
 assert.equal(partial.players.length,24);assert.equal(partial.diagnostics.length,8);
 assert.deepEqual(partial.players.map(p=>p.portrait_config.generation.seed.split(':').slice(0,2).join(':')),
  [previous+1,previous+3,previous+4].flatMap(n=>Array.from({length:8},(_,i)=>n+':'+i)));
 for(const p of partial.players)assert.equal(await store.verify(p,partial.compositions[p.id]),true);
 t.diagnostic('Synthetic latency + real PNG storage only: '+JSON.stringify(timings));
});

test('real JSONL child processes overlap and persist across batches',async t=>{
 const {spawn}=await import('node:child_process');
 const {createPortraitGenerationPool,createPortraitGenerationSession,createReusablePortraitGenerationSession}=await import('../../src/data-studio/services/portrait-generation.mjs');
 // Portable IPC fixture: separate OS processes; no native portrait assets needed.
 const script="const r=require('node:readline').createInterface({input:process.stdin});r.on('line',()=>{const start=Date.now();setTimeout(()=>console.log(JSON.stringify({ok:true,pid:process.pid,start,end:Date.now()})),80)});";
 const pool=createPortraitGenerationPool({size:4,factory:()=>createReusablePortraitGenerationSession(()=>createPortraitGenerationSession(()=>spawn(process.execPath,['-e',script],{stdio:['pipe','pipe','ignore'],windowsHide:true})))});
 t.after(()=>pool.close());
 const wave=()=>Promise.all(Array.from({length:4},()=>pool.request('{}','generate-master-batch')));
 const cold=await wave(),warm=await wave();
 assert.equal(new Set(cold.map(x=>x.pid)).size,4);
 assert.deepEqual(warm.map(x=>x.pid),cold.map(x=>x.pid));
 assert.ok(Math.max(...warm.map(x=>x.start))<Math.min(...warm.map(x=>x.end)), 'all four OS processes must overlap');
});
