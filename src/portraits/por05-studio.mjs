import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {getPlayer} from '../data-studio/services/players.mjs';
import {PortraitResolver} from './por05-resolver.mjs';
import {portraitHandler} from './por05-http.mjs';
import {NativeBridge,nativeDependencies} from './por05-native.mjs';
import {prepareNeutral} from './por05-images.mjs';
import {localAssociationSecret,effectiveResourceEpoch,runtimeAttestation,ensureCache} from './por05-runtime.mjs';

export async function createStudioPortraitService({db,matches,cacheRoot=process.env.BB_PORTRAIT_CACHE_ROOT,resourceEpoch=process.env.BB_PORTRAIT_RESOURCE_EPOCH,associationSecret=process.env.BB_PORTRAIT_ASSOCIATION_SECRET,compositionMode='production',contextFor=async()=>({})}){
 // Reject an unsafe existing cache before opening any native worker.
 try{
  // The Windows TEMP environment can use an 8.3 alias or different casing.
  // Canonicalize only the OS-selected parent for the default cache, never an
  // explicitly supplied cache path or the cache leaf itself.
  if(cacheRoot===undefined||cacheRoot==='')cacheRoot=resolve(await realpath(tmpdir()),'bb-por04-runtime');
  await ensureCache(cacheRoot);
 }catch(e){e.bbDiagnostic='STUDIO_CACHE_PREPARATION';throw e;}
 const bridge=new NativeBridge({cacheRoot});
 const neutral=await prepareNeutral();
 // Explicit deployment values are optional; automatic local provisioning is the default.
 const secret=associationSecret===undefined?await localAssociationSecret(cacheRoot):typeof associationSecret==='string'&&/^[a-f0-9]{64}$/.test(associationSecret)?associationSecret:null;
 const identity=await runtimeAttestation({cacheRoot,secret,python:bridge.python});
 const epochFor=async player=>{
  const effective=await effectiveResourceEpoch(player,{runtimeIdentity:identity});
  if(!effective)return null;
  if(resourceEpoch===undefined)return effective;
  return typeof resourceEpoch==='string'&&/^[a-f0-9]{64}$/.test(resourceEpoch)?effective+':'+resourceEpoch:null;
 };
 const dependencies=nativeDependencies({bridge,customRoot:fileURLToPath(new URL('../../assets/portraits/',import.meta.url)),contextFor,compositionMode,resourceEpochFor:epochFor,associationSecret:secret});
 const resolver=new PortraitResolver({...dependencies,neutral,journal:event=>console.info(JSON.stringify(event)),
  authenticate:async r=>matches(r.request?.headers['x-bb-token'])?'studio-admin':null,
  // Data Studio is a local administrative session with access to all players.
  // Game visibility requires a separate authoritative adapter, never this one.
  authorize:async identity=>identity==='studio-admin'?'allow':'deny',
  snapshot:async id=>{try{return await getPlayer(db,id);}catch(e){if(e.status===404)return null;throw e;}}
 });
 return {handle:portraitHandler(resolver),close:()=>{resolver.flushJournal();bridge.close();}};
}
