import {stat,mkdir,writeFile,unlink,readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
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

 // Validate the WebP container and canvas dimensions before accepting uploads.
export function validateIllustrationUpload(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<30||bytes.length>8*1024*1024)throw bad('Fichier WebP invalide ou trop volumineux');
 if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||bytes.readUInt32LE(4)!==bytes.length-8)throw bad('Conteneur WebP invalide');
 let width,height,canvas,frames=0;
 for(let offset=12;offset<bytes.length;){
  if(offset+8>bytes.length)throw bad('Bloc WebP tronqué');
  const kind=bytes.toString('ascii',offset,offset+4),size=bytes.readUInt32LE(offset+4),p=offset+8,end=p+size;
  if(end+(size%2)>bytes.length)throw bad('Bloc WebP tronqué');
  if(kind==='ANIM'||kind==='ANMF')throw bad('Illustration animée non autorisée');
  if(kind==='VP8X'){
   if(size!==10||canvas||(bytes[p]&2))throw bad('En-tête WebP étendu invalide');
   canvas=[1+bytes.readUIntLE(p+4,3),1+bytes.readUIntLE(p+7,3)];
  }else if(kind==='VP8 '){
   if(size<10||(bytes[p]&1)||bytes[p+3]!==157||bytes[p+4]!==1||bytes[p+5]!==42)throw bad('Image VP8 invalide');
   width=bytes.readUInt16LE(p+6)&16383;height=bytes.readUInt16LE(p+8)&16383;frames++;
  }else if(kind==='VP8L'){
   if(size<5||bytes[p]!==47)throw bad('Image VP8L invalide');
   const bits=bytes.readUInt32LE(p+1);width=(bits&16383)+1;height=((bits>>>14)&16383)+1;frames++;
  }
  offset=end+(size%2);
 }
 if(frames!==1||width!==1536||height!==512||(canvas&&(canvas[0]!==width||canvas[1]!==height)))throw bad('Illustration WebP statique de 1536 × 512 pixels requise');
 return {width,height,format:'webp',size:bytes.length};
}

export async function importEventIllustration(db,{code,name,category,bytes},{root=new URL('../../../assets/ui/illustrations/',import.meta.url)}={}){
 checkCode(code);
 if(typeof name!=='string'||!name.trim()||name.trim().length>160||typeof category!=='string'||!category.trim()||category.trim().length>80)throw bad('Nom ou catégorie invalide');
 validateIllustrationUpload(bytes);
 // Generate the physical filename independently of user input. Never overwrite.
 const filename='event-'+randomUUID()+'.webp';
 const target=new URL(filename,root);
 await mkdir(root,{recursive:true});
 await writeFile(target,bytes,{flag:'wx',mode:0o644});
 try{
  const result=await db.query('INSERT INTO public.event_illustrations(code,name,category,filename) VALUES($1,$2,$3,$4) RETURNING *',[code,name.trim(),category.trim(),filename]);
  return result.rows[0];
 }catch(error){
  // On an ambiguous connection failure retain the file: the insert may have committed.
  if(typeof error.code==='string'&&/^23/.test(error.code))await unlink(target);
  if(error.code==='23505')throw conflict('Code illustration déjà utilisé');
  throw error;
 }
}

export async function replaceEventIllustration(db,code,bytes,{root=new URL('../../../assets/ui/illustrations/',import.meta.url)}={}){
 checkCode(code);
 validateIllustrationUpload(bytes);
 const filename='event-'+randomUUID()+'.webp';
 const target=new URL(filename,root);
 await mkdir(root,{recursive:true});
 await writeFile(target,bytes,{flag:'wx',mode:0o644});
 let result;
 try{
  result=await db.query('UPDATE public.event_illustrations SET filename=$2 WHERE code=$1 RETURNING *',[code,filename]);
 }catch(error){
  if(typeof error.code==='string'&&/^23/.test(error.code))await unlink(target);
  throw error;
 }
 if(!result.rows.length){await unlink(target);throw missing();}
 // Retain previous assets for snapshots and existing clients.
 return result.rows[0];
}
export async function duplicateEventIllustration(db,sourceCode,{code,name,category},{root=new URL('../../../assets/ui/illustrations/',import.meta.url)}={}){
 checkCode(sourceCode);checkCode(code);
 const found=await db.query('SELECT filename FROM public.event_illustrations WHERE code=$1',[sourceCode]);
 if(!found.rows.length)throw missing();
 const filename=found.rows[0].filename;
 if(!/^[a-z0-9][a-z0-9-]*[.]webp$/.test(filename))throw bad('Nom de fichier source invalide');
 let bytes;
 try{bytes=await readFile(new URL(filename,root));}
 catch(error){if(error.code==='ENOENT')throw conflict('Fichier source absent');throw error;}
 return importEventIllustration(db,{code,name,category,bytes},{root});
}
