import {performance} from 'node:perf_hooks';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {getPlayer} from '../data-studio/services/players.mjs';
import {PortraitResolver} from './por05-resolver.mjs';
import {portraitHandler} from './por05-http.mjs';
import {NativeBridge,nativeDependencies} from './por05-native.mjs';
import {prepareNeutral,readCustom,customVariant} from './por05-images.mjs';
import {hash,failure} from './por05-contract.mjs';
import {assertPrivateDirectory} from './por05-permissions.mjs';
import {createStudioPortraitStore,studioPortraitKey} from './studio-portrait-store.mjs';
import {portraitGeneration,createPortraitGenerationSession} from '../data-studio/services/portrait-generation.mjs';
import {localAssociationSecret,effectiveResourceEpoch,runtimeAttestation,ensureCache} from './por05-runtime.mjs';

async function createLegacyStudioPortraitService({db,matches,cacheRoot=process.env.BB_PORTRAIT_CACHE_ROOT,resourceEpoch=process.env.BB_PORTRAIT_RESOURCE_EPOCH,associationSecret=process.env.BB_PORTRAIT_ASSOCIATION_SECRET,compositionMode='production',contextFor=async()=>({})}){
 // Reject an unsafe existing cache before opening any native worker.
 try{
  // The Windows TEMP environment can use an 8.3 alias or different casing.
  // Canonicalize only the OS-selected parent for the default cache, never an
  // explicitly supplied cache path or the cache leaf itself.
  if(cacheRoot===undefined||cacheRoot==='')cacheRoot=resolve(await realpath(tmpdir()),'bb-por04-runtime');
  await ensureCache(cacheRoot);
 }catch(e){e.bbDiagnostic='STUDIO_CACHE_PREPARATION';throw e;}
 // Local administrative cold renders may queue behind another native operation.
 const bridge=new NativeBridge({cacheRoot,queueMs:30000});
 const neutral=await prepareNeutral();
 // Explicit deployment values are optional; automatic local provisioning is the default.
 const secret=associationSecret===undefined?await localAssociationSecret(cacheRoot):typeof associationSecret==='string'&&/^[a-f0-9]{64}$/.test(associationSecret)?associationSecret:null;
 const identity=await runtimeAttestation({cacheRoot,secret,python:bridge.python});
 // Data Studio trusts the verified resource snapshot for this local session.
 // Restart Studio after changing graphic resources or the composition engine.
 // Failed attestations are never cached; native projection remains independent.
 const sessionEpochs=new Map();
 const epochFor=async player=>{
  const p=player?.portrait_config?.provenance;
  if(!identity||! /^[a-f0-9]{64}$/.test(p?.catalogueSha256??'')||! /^[a-f0-9]{64}$/.test(p?.resourceManifestSha256??''))return null;
  const key=p.catalogueSha256+':'+p.resourceManifestSha256;
  if(sessionEpochs.has(key))return sessionEpochs.get(key);
  const pending=(async()=>{
   const effective=await effectiveResourceEpoch(player,{runtimeIdentity:identity});
   if(!effective)return null;
   if(resourceEpoch===undefined)return effective;
   return typeof resourceEpoch==='string'&&/^[a-f0-9]{64}$/.test(resourceEpoch)?effective+':'+resourceEpoch:null;
  })();
  if(sessionEpochs.size>=32)return pending;
  sessionEpochs.set(key,pending);
  try{const value=await pending;if(!value)sessionEpochs.delete(key);return value;}
  catch(e){sessionEpochs.delete(key);throw e;}
 };
 const dependencies=nativeDependencies({bridge,customRoot:fileURLToPath(new URL('../../assets/portraits/',import.meta.url)),contextFor,compositionMode,resourceEpochFor:epochFor,associationSecret:secret});
 // Diagnostic local budget only; the shared resolver and game defaults remain unchanged.
 // Each native operation retains its independent 30-second watchdog.
 const timed=(phase,fn)=>async(...args)=>{
  const start=performance.now();let ok=false;
  try{const result=await fn(...args);ok=true;return result;}
  finally{console.info(JSON.stringify({event:'portrait-resolution-timing',phase,elapsedMs:Math.round(performance.now()-start),ok}));}
 };
 const resolver=new PortraitResolver({...dependencies,
  resourceEpochFor:timed('resource-epoch',dependencies.resourceEpochFor),
  inspect:timed('inspect',dependencies.inspect),
  materialize:timed('materialize',dependencies.materialize),
  resolutionMs:65000,totalMs:70000,neutral,journal:event=>console.info(JSON.stringify(event)),
  authenticate:async r=>matches(r.request?.headers['x-bb-token'])?'studio-admin':null,
  // Data Studio is a local administrative session with access to all players.
  // Game visibility requires a separate authoritative adapter, never this one.
  authorize:async identity=>identity==='studio-admin'?'allow':'deny',
  snapshot:async id=>{try{return await getPlayer(db,id);}catch(e){if(e.status===404)return null;throw e;}}
 });
 return {handle:portraitHandler(resolver),close:()=>{resolver.flushJournal();bridge.close();}};
}

// Local Studio serves the already-verified master instead of starting POR04 for
// each thumbnail. Game/qualification adapters retain their original contract.
export async function createStudioPortraitService(options){
 const {db,matches,contextFor,compositionMode='production',resourceEpoch=process.env.BB_PORTRAIT_RESOURCE_EPOCH,associationSecret=process.env.BB_PORTRAIT_ASSOCIATION_SECRET}=options;
 if(contextFor!==undefined||compositionMode!=='production'||resourceEpoch!==undefined)return createLegacyStudioPortraitService(options);
 let cacheRoot=options.cacheRoot??process.env.BB_PORTRAIT_CACHE_ROOT;
 if(!cacheRoot)cacheRoot=resolve(await realpath(tmpdir()),'bb-por04-runtime');
 await ensureCache(cacheRoot);
 const secret=associationSecret===undefined?await localAssociationSecret(cacheRoot):associationSecret;
 let worker=createPortraitGenerationSession(),closing=false;
 const compose=async player=>{
  if(closing)throw failure('SERVICE_BUSY');
  try{return await portraitGeneration('compose-master',{race:player.race_id,gender:player.gender,config:player.portrait_config},{session:worker});}
  catch(e){
   if(e.code==='PORTRAIT_GENERATOR_UNAVAILABLE'){worker.close();worker=createPortraitGenerationSession();throw failure('RENDER_FAILED');}
   if(e.code==='HISTORICAL_REFERENCE_UNAVAILABLE')throw failure('RESOURCE_UNAVAILABLE');
   throw failure('RENDER_FAILED');
  }
 };
 const store=await createStudioPortraitStore({cacheRoot,secret,compose,protectDirectory:assertPrivateDirectory});
 const neutral=await prepareNeutral();
 const customRoot=fileURLToPath(new URL('../../assets/portraits/',import.meta.url));
 const resolver=new PortraitResolver({
  neutral,journal:event=>console.info(JSON.stringify(event)),
  authenticate:async r=>matches(r.request?.headers['x-bb-token'])?'studio-admin':null,
  authorize:async identity=>identity==='studio-admin'?'allow':'deny',
  snapshot:async id=>{try{return await getPlayer(db,id);}catch(e){if(e.status===404)return null;throw e;}},
  async customSourceFor(player){try{const bytes=await readCustom(customRoot,player.portrait_path);return {epoch:hash(bytes),bytes};}catch(e){return {epoch:'error:'+e.code,code:e.code};}},
  async inspect(player,p,renderId){
   if(player.portrait_path!=null)return {associated:false,customCandidate:true,revision:player.revision};
   const master=await store.read(player);
   if(!master)return {associated:false,revision:studioPortraitKey(player)};
   const v=await store.variant(master,p);
   return renderId&&renderId!==v.renderId?{associated:false}:v;
  },
  async materialize(player,p,known){
   if(player.portrait_path!=null){
    if(known?.customSource?.code)throw failure(known.customSource.code);
    return customVariant(known?.customSource?.bytes??await readCustom(customRoot,player.portrait_path),p);
   }
   return store.variant(await store.restore(player),p);
  }
 });
 async function warmExisting(){
  let restored=0,reused=0,failed=0;
  try{
   // Read only: leave every saved player and its appearance untouched.
   const {rows}=await db.query('SELECT id,race_id,gender,portrait_config,portrait_path FROM public.players WHERE portrait_config IS NOT NULL AND portrait_path IS NULL ORDER BY race_id,gender,id LIMIT 1000');
   for(const p of rows){
    if(closing)return;
    try{if(await store.read(p))reused++;else{await store.restore(p);restored++;}}catch{failed++;}
   }
   if(!closing)console.info(JSON.stringify({event:'studio-portrait-restoration',restored,reused,failed}));
  }catch{if(!closing)console.info(JSON.stringify({event:'studio-portrait-restoration',code:'READ_FAILED'}));}
 }
 return {handle:portraitHandler(resolver),store,warmExisting,close:()=>{closing=true;store.close();worker.close();resolver.flushJournal();}};
}
