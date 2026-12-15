import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readCustom,validateCustomSource,customVariant} from '../../portraits/por05-images.mjs';
const root=resolve(fileURLToPath(new URL('../../../assets/portraits/',import.meta.url)));
const reject=()=>{throw Object.assign(Error('Portrait indisponible ou non autorisé'),{status:404});};
export async function readPlayerPortrait(path){
 try{
  const bytes=await readCustom(root,path),meta=await validateCustomSource(bytes);
  return {bytes,mime:'image/'+meta.format,...meta,digest:createHash('sha256').update(bytes).digest('hex')};
 }catch{reject();}
}
export async function previewPermanent(path,size){
 const source=await readPlayerPortrait(path);
 const variant=await customVariant(source.bytes,{size,format:'png',lossless:true});
 return {source,bytes:variant.bytes};
}
