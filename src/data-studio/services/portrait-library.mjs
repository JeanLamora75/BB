import {opendir,lstat,realpath} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readPlayerPortrait,previewPermanent} from './player-portraits.mjs';
const root=resolve(fileURLToPath(new URL('../../../assets/portraits/',import.meta.url)));
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const ref=/^assets\/portraits\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp)$/i;
const metadata=({bytes,mime,...m})=>({...m,bytes:bytes.length});
export function createPortraitLibrary(){
 // Session-local inventory, bounded scan, no arbitrary filesystem input.
 let inventory=null;
 async function list(){
  if(inventory)return inventory;
  if(await realpath(root)!==root)fail('Bibliothèque indisponible',503);
  const items=[];let visited=0;
  async function walk(dir,rel,depth){
   if(depth>12)return;
   if(await realpath(dir)!==dir)return;
   const handle=await opendir(dir);
   for await(const entry of handle){
    if(++visited>12000)fail('Bibliothèque trop volumineuse',503);
    if(entry.isSymbolicLink()||! /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(entry.name)||entry.name.toLowerCase()==='cache')continue;
    const path=join(dir,entry.name),name=rel+'/'+entry.name;
    const st=await lstat(path);
    if(st.isSymbolicLink())continue;
    if(st.isDirectory()&&/^[A-Za-z0-9_-]+$/.test(entry.name))await walk(path,name,depth+1);
    else if(st.isFile()&&st.nlink===1&&ref.test(name)&&name.length<=500)items.push(name);
   }
  }
  await walk(root,'assets/portraits',0);
  inventory=items.sort();return inventory;
 }
 async function checked(path){
  if(typeof path!=='string'||!ref.test(path)||!(await list()).includes(path))fail('Portrait indisponible ou non autorisé',404);
  return readPlayerPortrait(path);
 }
 return async(action,data)=>{
  if(!data||typeof data!=='object'||Array.isArray(data))fail('Requête invalide');
  if(action==='list'){
   const {q='',format='',page=1}=data;
   if(typeof q!=='string'||q.length>120||!['','png','jpeg','webp'].includes(format)||!Number.isInteger(page)||page<1||page>1000)fail('Filtres invalides');
   const paths=(await list()).filter(p=>p.toLowerCase().includes(q.toLowerCase()));
   // Decode only the bounded page of candidates. Incompatible resources are omitted.
   const offset=(page-1)*12,rows=[];
   for(const path of paths.slice(offset,offset+12)){
    try{const source=await checked(path);if(!format||source.format===format)rows.push({path,...metadata(source)});}catch{}
   }
   return {rows,hasMore:offset+12<paths.length,page};
  }
  const source=await checked(data.path);
  if(action==='verify')return {path:data.path,...metadata(source)};
  if(!['thumbnail','preview'].includes(action))fail('Action interdite');
  if(typeof data.digest!=='string'||data.digest!==source.digest)fail('Portrait modifié : nouvelle vérification requise',409);
  const result=await previewPermanent(data.path,action==='thumbnail'?128:256);
  if(result.source.digest!==source.digest)fail('Portrait modifié : nouvelle vérification requise',409);
  return {png:result.bytes.toString('base64'),digest:source.digest};
 };
}
