// Use the original R2 verifier and authenticated, on-disk master store.
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {realpath} from 'node:fs/promises';
export const productionClubPortraits={async open(db,job){
 const [{loadR2GenerationSnapshot,assertR2Portrait,generationDigest},{loadGenerationSnapshot},{portraitGeneration,createReusablePortraitGenerationSession},{createStudioPortraitStore},{ensureCache,localAssociationSecret},{assertPrivateDirectory}]=await Promise.all([
  import('../../src/data-studio/services/player-generation-r2.mjs'),import('../../src/data-studio/services/player-generation.mjs'),import('../../src/data-studio/services/portrait-generation.mjs'),import('../../src/portraits/studio-portrait-store.mjs'),import('../../src/portraits/por05-runtime.mjs'),import('../../src/portraits/por05-permissions.mjs')]);
 const session=createReusablePortraitGenerationSession();let store;
 const payload=p=>({race:p.race_id,gender:p.gender,config:p.portrait_config});
 const compose=p=>portraitGeneration('compose-master',payload(p),{session});
 const same=(a,b)=>generationDigest(a)===generationDigest(b);
 try{
  const cacheRoot=process.env.BB_PORTRAIT_CACHE_ROOT||resolve(await realpath(tmpdir()),'bb-por04-runtime');await ensureCache(cacheRoot);
  const secret=process.env.BB_PORTRAIT_ASSOCIATION_SECRET??await localAssociationSecret(cacheRoot);
  store=await createStudioPortraitStore({cacheRoot,secret,compose,protectDirectory:assertPrivateDirectory});
  const snapshot=await loadR2GenerationSnapshot(db,job.race_id,{fast:true,session});
  const checkReferences=async()=>{
   const fresh=await loadGenerationSnapshot(db,job.race_id);
   if(fresh.revision!==job.draft.referenceRevision)throw Error('REFERENCES_CHANGED');
  };
  await checkReferences();
  if(!snapshot.graphics.male?.allowed)throw Error('NOT_HOMOLOGATED');
  return {checkReferences,async generate(p){
   const {config}=await portraitGeneration('generate',{race:p.race_id,gender:p.gender,existing:false,replace:false},{session});
   const validated=(await portraitGeneration('validate-production',{...payload(p),config},{session})).config;
   if(!same(config,validated)||!same(config.provenance,snapshot.graphics.male.provenance)||config.generation?.mode!=='production'||config.identity?.speciesId!==p.race_id||config.identity?.gender!==p.gender||config.identity?.appearanceRevision!==1)throw Error('INVALID_GRAPHIC_IDENTITY');
   return config;
  },async finalize(p){
   const result=await compose(p),v=result.verification;
   if(result.ok!==true||!v||!Object.entries(p.portrait_config.provenance).every(([k,x])=>v.provenance?.[k]===x))throw Error('COMPOSITION_FAILED');
   const proof={configSha256:generationDigest(p.portrait_config),pngSha256:v.pngSha256,pixelSha256:v.pixelSha256,width:v.width,height:v.height,mode:v.mode,alphaStatus:v.alphaStatus};
   assertR2Portrait(p,snapshot,proof);await store.put(p,result,proof);return proof;
  },async verify(p,proof){try{assertR2Portrait(p,snapshot,proof);return await store.verify(p,proof);}catch{return false;}},close(){store.close();session.close();}};
 }catch(e){store?.close();session.close();throw e;}
}};
