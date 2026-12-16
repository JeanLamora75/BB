import {withGenerationReferenceLock} from './generation-reference-lock.mjs';
import {readFile,open,rename,unlink,lstat} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {loadSharedReferences,validateSharedReferences,validateMorphology} from '../../../scripts/shared-references.mjs';
const root=new URL('../../../',import.meta.url);
const digest=b=>createHash('sha256').update(b).digest('hex');
const fail=(message,status=400)=>Object.assign(Error(message),{status});
let queue=Promise.resolve();
export function createRaceStore(base=root){
 const file=new URL('data/references/races.json',base);
 async function read(){
  const stat=await lstat(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)throw fail('Unsafe race catalogue',409);
  const bytes=await readFile(file),data=JSON.parse(bytes);
  const all=await loadSharedReferences(base);validateSharedReferences({...all,races:data});
  return {bytes,data,revision:digest(bytes)};
 }
 async function list(){const {data,revision}=await read();return {...data,revision};}
 async function change(id,input){
  const task=queue.then(()=>withGenerationReferenceLock(async()=>{
   if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!=='morphology,revision')throw fail('morphology and revision required');
   try{validateMorphology(input.morphology);}catch(e){throw fail(e.message);}
   const {data,revision}=await read();
   if(input.revision!==revision)throw fail('Catalogue changed; reload before saving',409);
   const race=data.races.find(r=>r.id===id);if(!race)throw fail('Unknown race',404);
   race.morphology=input.morphology;
   const tmp=new URL('data/references/.races-'+randomUUID()+'.tmp',base);
   const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
   try{
    const handle=await open(tmp,'wx',0o600);try{await handle.writeFile(bytes);await handle.sync();}finally{await handle.close();}
    if((await read()).revision!==revision)throw fail('Catalogue changed; reload before saving',409);
    await rename(tmp,file);
   }finally{await unlink(tmp).catch(()=>{});}
   return {...data,revision:digest(bytes)};
  }));queue=task.catch(()=>{});return task;
 }
 return {list,change};
}
export const raceStore=createRaceStore();
