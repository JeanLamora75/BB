// Use the original R2 verifier and authenticated, on-disk master store.
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {selectPortraitPython} from '../../src/portraits/python-runtime.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
import {diagnosticCode,diagnosticError} from './diagnostics.mjs';
async function loadDependencies(){
 const [{loadR2GenerationSnapshot,assertR2Portrait,generationDigest},{loadGenerationSnapshot},{portraitGeneration,createReusablePortraitGenerationSession},{createStudioPortraitStore},{ensureCache,localAssociationSecret},{assertPrivateDirectory}]=await Promise.all([
  import('../../src/data-studio/services/player-generation-r2.mjs'),import('../../src/data-studio/services/player-generation.mjs'),import('../../src/data-studio/services/portrait-generation.mjs'),import('../../src/portraits/studio-portrait-store.mjs'),import('../../src/portraits/por05-runtime.mjs'),import('../../src/portraits/por05-permissions.mjs')]);
 return {loadR2GenerationSnapshot,assertR2Portrait,generationDigest,loadGenerationSnapshot,portraitGeneration,createReusablePortraitGenerationSession,createStudioPortraitStore,ensureCache,localAssociationSecret,assertPrivateDirectory};
}
export function createProductionClubPortraits({load=loadDependencies,env=process.env,platform=process.platform,exists,defaultCache=async()=>resolve(await realpath(tmpdir()),'bb-por04-runtime')}={}){
 return {async open(db,job){
  if(platform==='win32'&&!selectPortraitPython(root,{platform,env,exists}))throw diagnosticError('PORTRAIT_PYTHON_MISSING');
  const {loadR2GenerationSnapshot,assertR2Portrait,generationDigest,loadGenerationSnapshot,portraitGeneration,createReusablePortraitGenerationSession,createStudioPortraitStore,ensureCache,localAssociationSecret,assertPrivateDirectory}=await load();
  const session=createReusablePortraitGenerationSession();let store;
  const payload=p=>({race:p.race_id,gender:p.gender,config:p.portrait_config});
  const compose=p=>portraitGeneration('compose-master',payload(p),{session});
  const same=(a,b)=>generationDigest(a)===generationDigest(b);
  try{
   try{
    const cacheRoot=env.BB_PORTRAIT_CACHE_ROOT||await defaultCache();await ensureCache(cacheRoot);
    const secret=env.BB_PORTRAIT_ASSOCIATION_SECRET??await localAssociationSecret(cacheRoot);
    if(!/^[a-f0-9]{64}$/.test(secret??''))throw diagnosticError('PORTRAIT_CACHE_UNAVAILABLE');
    store=await createStudioPortraitStore({cacheRoot,secret,compose,protectDirectory:assertPrivateDirectory});
   }catch{throw diagnosticError('PORTRAIT_CACHE_UNAVAILABLE');}
   const snapshot=await loadR2GenerationSnapshot(db,job.race_id,{fast:true,session});
   const checkReferences=async()=>{
    const fresh=await loadGenerationSnapshot(db,job.race_id);
    if(fresh.revision!==job.draft.referenceRevision)throw diagnosticError('REFERENCES_CHANGED');
   };
   await checkReferences();
   const graphic=snapshot.graphics.male;
   if(!graphic?.allowed){
    const fallback=graphic?.status==='candidate'?'NOT_HOMOLOGATED':'CATALOGUE_UNAVAILABLE';
    // R2 distinguishes missing runtime/resources from an unhomologated race.
    throw diagnosticError(diagnosticCode({code:graphic?.diagnostic},fallback));
   }
   return {checkReferences,async generate(p){
    const {config}=await portraitGeneration('generate',{race:p.race_id,gender:p.gender,existing:false,replace:false},{session});
    const validated=(await portraitGeneration('validate-production',{...payload(p),config},{session})).config;
    if(!same(config,validated)||!same(config.provenance,graphic.provenance)||config.generation?.mode!=='production'||config.identity?.speciesId!==p.race_id||config.identity?.gender!==p.gender||config.identity?.appearanceRevision!==1)throw diagnosticError('INVALID_GRAPHIC_IDENTITY');
    return config;
   },async finalize(p){
    const result=await compose(p),v=result.verification;
    if(result.ok!==true||!v||!Object.entries(p.portrait_config.provenance).every(([k,x])=>v.provenance?.[k]===x))throw diagnosticError('COMPOSITION_FAILED');
    const proof={configSha256:generationDigest(p.portrait_config),pngSha256:v.pngSha256,pixelSha256:v.pixelSha256,width:v.width,height:v.height,mode:v.mode,alphaStatus:v.alphaStatus};
    assertR2Portrait(p,snapshot,proof);await store.put(p,result,proof);return proof;
   },async verify(p,proof){try{assertR2Portrait(p,snapshot,proof);return await store.verify(p,proof);}catch{return false;}},close(){try{store.close();}finally{session.close();}}};
  }catch(e){try{store?.close();}finally{session.close();}throw e;}
 }};
}
export const productionClubPortraits=createProductionClubPortraits();
