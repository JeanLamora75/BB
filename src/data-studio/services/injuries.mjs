import {withGenerationReferenceLock} from './generation-reference-lock.mjs';
import {readFile,open,rename,unlink,lstat} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {loadSharedReferences,validateSharedReferences} from '../../../scripts/shared-references.mjs';
const root=new URL('../../../',import.meta.url);
const digest=b=>createHash('sha256').update(b).digest('hex');
const fail=(message,status=400)=>Object.assign(Error(message),{status});
export function createInjuryStore(base=root){
 const file=new URL('data/references/injuries.json',base);
 async function read(){
  const stat=await lstat(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)throw fail('Catalogue non sûr',409);
  const bytes=await readFile(file),data=JSON.parse(bytes);
  const all=await loadSharedReferences(base);validateSharedReferences({...all,injuries:data});
  return {data,all,revision:digest(bytes)};
 }
 async function list(){const {data,revision}=await read();return {...data,revision};}
 async function change(id,input,create=false){return withGenerationReferenceLock(async()=>{
  if(!input||Object.keys(input).sort().join(',')!=='durationHours,durationMatches,revision,severity')throw fail('Champs invalides');
  const {data,all,revision}=await read();
  if(input.revision!==revision)throw fail('Catalogue modifié : actualiser',409);
  let injury=data.injuries.find(i=>i.id===id);
  if(create){
   if(injury)throw fail('Identifiant déjà utilisé',409);
   if(!/^[a-z][a-z0-9_]{0,79}$/.test(id))throw fail('Identifiant invalide');
   injury={id,durationHours:null,missNextMatch:false,niggle:false,modifier:null,terminal:false,availability:'future'};
   data.injuries.push(injury);
  }else if(!injury)throw fail('Blessure inconnue',404);
  const {severity,durationHours,durationMatches}=input;
  if(injury.terminal&&severity!=='fatal'||!injury.terminal&&severity==='fatal')throw fail('Gravité incompatible');
  if(severity==='light'&&(injury.terminal||injury.niggle||injury.modifier!==null||injury.missNextMatch||durationMatches!==null))throw fail('Blessure légère incompatible');
  Object.assign(injury,{severity,durationHours,durationMatches});
  try{validateSharedReferences({...all,injuries:data});}catch(e){throw fail(e.message);}
  const tmp=new URL('data/references/.injuries-'+randomUUID()+'.tmp',base),bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
  try{const h=await open(tmp,'wx',0o600);try{await h.writeFile(bytes);await h.sync();}finally{await h.close();}
   if((await read()).revision!==revision)throw fail('Catalogue modifié : actualiser',409);
   await rename(tmp,file);
  }finally{await unlink(tmp).catch(()=>{});}
  return {...data,revision:digest(bytes)};
 });}
 return {list,change,create:(id,input)=>change(id,input,true)};
}
export const injuryStore=createInjuryStore();
