import {fileURLToPath} from 'node:url';
import {getPlayer} from './players.mjs';
import {validatePortraitWrite} from './portrait-write-contract.mjs';
import {readCustom,validateCustomSource} from '../../portraits/por05-images.mjs';
const root=fileURLToPath(new URL('../../../assets/portraits/',import.meta.url));
const result=(status,code)=>({status,code,render:'not_verified'});
const unknown=()=>result('unverified','NOT_VERIFIED');
const absent=()=>result('absent','ABSENT');
const verified=()=>result('verified','SOURCE_VERIFIED');
const historical=new Set(['HISTORICAL_REFERENCE_UNAVAILABLE','HISTORICAL_RESOURCE_UNAVAILABLE','RESOURCE_DIGEST_MISMATCH','MANIFEST_MISMATCH','CATALOGUE_UNAVAILABLE','UNKNOWN_REFERENCE','ENGINE_SOURCE_UNAVAILABLE','ENGINE_REVISION_UNAVAILABLE']);
const invalid=new Set(['INVALID_STRUCTURE','IDENTITY_MISMATCH','TEMPLATE_MISMATCH','SLOT_NOT_APPLICABLE','OPTIONAL_SLOT_NOT_EXPLICIT','REQUIRED_COMPONENT','PALETTE_NOT_APPLICABLE']);
async function procedural(p){
 if(p.portrait_config==null)return absent();
 try{
  // Independent projection of the persisted source; no migration, normalization or write.
  await validatePortraitWrite({...p,portrait_path:null},null,{normalize:false});
  return verified();
 }catch(e){
  if(e.code==='NOT_HOMOLOGATED')return result('not_homologated','NOT_HOMOLOGATED');
  if(historical.has(e.code))return result('unavailable','HISTORICAL_REFERENCE_UNAVAILABLE');
  if(invalid.has(e.code))return result('invalid','INVALID_CONFIG');
  return unknown();
 }
}
async function custom(p){
 if(p.portrait_path==null)return absent();
 const path=p.portrait_path;
 if(typeof path!=='string'||path.length>500||!/^assets\\/portraits\\/(?:[A-Za-z0-9_-]+\\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\\.(?:png|jpe?g|webp)$/i.test(path)||/(^|\\/)cache(\\/|$)/i.test(path))return result('denied','RESOURCE_NOT_AUTHORIZED');
 try{
  const bytes=await readCustom(root,path);
  try{await validateCustomSource(bytes);}catch{return result('invalid','CUSTOM_INVALID');}
  return verified();
 }catch(e){
  if(e.code==='CUSTOM_MISSING'||e.code==='CUSTOM_UNAVAILABLE')return result('unavailable','HISTORICAL_REFERENCE_UNAVAILABLE');
  if(e.code==='CUSTOM_INVALID')return result('unverified','CUSTOM_REJECTED');
  return unknown();
 }
}
export async function inspectPortraitHistory(db,id,revision){
 const player=await getPlayer(db,id);
 if(player.revision!==revision)throw Object.assign(Error('Révision obsolète'),{status:409});
 const [configuration,personalized]=await Promise.all([procedural(player),custom(player)]);
 const latest=await getPlayer(db,id);
 if(latest.revision!==revision)throw Object.assign(Error('Révision obsolète'),{status:409});
 return {playerId:player.id,revision,configuration,personalized};
}
