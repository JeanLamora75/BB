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
