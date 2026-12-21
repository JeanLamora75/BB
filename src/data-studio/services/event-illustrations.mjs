import {stat} from 'node:fs/promises';
import {resolveEventIllustration} from '../../events/illustrations.mjs';

// Read-only inventory of the shared illustration library. Missing artwork is
// reported separately from an invalid reference and never blocks the editor.
export async function listEventIllustrations(db,{root=new URL('../../../assets/ui/illustrations/',import.meta.url)}={}){
 const {rows}=await db.query(`SELECT opening_illustration_code AS illustration_code,'event_opening' AS usage_type,code FROM public.events WHERE opening_illustration_code IS NOT NULL
 UNION ALL SELECT closing_illustration_code,'event_closing',code FROM public.events WHERE closing_illustration_code IS NOT NULL
 UNION ALL SELECT illustration_code,'outcome',code FROM public.outcomes WHERE illustration_code IS NOT NULL
 ORDER BY illustration_code,usage_type,code`);
 const usages=new Map();
 for(const {illustration_code,...usage} of rows){
  if(!usages.has(illustration_code))usages.set(illustration_code,[]);
  usages.get(illustration_code).push(usage);
 }
 const catalog=await db.query('SELECT code,name,category,filename,archived,protected FROM public.event_illustrations ORDER BY category,name,code');
 return Promise.all(catalog.rows.map(async entry=>{
  const {code,filename:file}=entry;
  let available=false;
  try{available=(await stat(new URL(file,root))).isFile();}
  catch(error){if(!['ENOENT','ENOTDIR'].includes(error.code))throw error;}
  return {...resolveEventIllustration(code),...entry,src:'/assets/ui/illustrations/'+file,file,available,usages:usages.get(code)??[]};
 }));
}

const bad=message=>Object.assign(new Error(message),{status:400});
const conflict=message=>Object.assign(new Error(message),{status:409});
const missing=()=>Object.assign(new Error('Illustration introuvable'),{status:404});
function checkCode(code){if(typeof code!=='string'||!/^[a-z][a-z0-9_]{0,79}$/.test(code))throw bad('Code illustration invalide');}
export async function updateIllustrationMetadata(db,code,{name,category}={}){
 checkCode(code);
 if(typeof name!=='string'||!name.trim()||name.trim().length>160||typeof category!=='string'||!category.trim()||category.trim().length>80)throw bad('Nom ou catégorie invalide');
 const result=await db.query('UPDATE public.event_illustrations SET name=$2,category=$3 WHERE code=$1 RETURNING *',[code,name.trim(),category.trim()]);
 if(!result.rows.length)throw missing();
 return result.rows[0];
}
export async function setIllustrationArchived(db,code,archived){
 checkCode(code);
 if(typeof archived!=='boolean')throw bad('Statut archive invalide');
 const result=await db.query('UPDATE public.event_illustrations SET archived=$2 WHERE code=$1 AND (NOT protected OR NOT $2) RETURNING *',[code,archived]);
 if(!result.rows.length){
  const found=await db.query('SELECT code FROM public.event_illustrations WHERE code=$1',[code]);
  if(!found.rows.length)throw missing();
  throw conflict('Illustration protégée');
 }
 return result.rows[0];
}
export async function deleteIllustrationMetadata(db,code){
 checkCode(code);
 try{
  const result=await db.query('DELETE FROM public.event_illustrations WHERE code=$1 AND NOT protected RETURNING code',[code]);
  if(!result.rows.length){
   const found=await db.query('SELECT code FROM public.event_illustrations WHERE code=$1',[code]);
   if(!found.rows.length)throw missing();
   throw conflict('Illustration protégée');
  }
  return result.rows[0];
 }catch(error){
  if(error.code==='23503')throw conflict('Illustration encore utilisée');
  throw error;
 }
}
