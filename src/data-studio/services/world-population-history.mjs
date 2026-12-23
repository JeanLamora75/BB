import {mkdir,readFile,readdir,rename,open,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {runtimePaths} from '../../../scripts/data-studio/postgres-contract.mjs';
const valid=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
export function createPopulationHistory(database,root=runtimePaths().logs){
 if(!['bb','bb_test'].includes(database))throw Error('Base inconnue');
 const dir=join(root,'world-population',database);
 const file=id=>{if(!valid(id))throw Object.assign(Error('Rapport invalide'),{status:400});return join(dir,id+'.json');};
 async function save(report){await mkdir(dir,{recursive:true});const target=file(report.id),temp=target+'.'+randomUUID()+'.tmp';let handle;try{handle=await open(temp,'wx',0o600);await handle.writeFile(JSON.stringify(report));await handle.sync();await handle.close();handle=null;await rename(temp,target);}finally{if(handle)await handle.close();await unlink(temp).catch(()=>{});}}
 async function read(id){try{return JSON.parse(await readFile(file(id),'utf8'));}catch(e){if(e.code==='ENOENT')throw Object.assign(Error('Rapport introuvable'),{status:404});throw e;}}
 const summary=({entries,...r})=>r;
 async function list(){let names;try{names=await readdir(dir);}catch(e){if(e.code==='ENOENT')return [];throw e;}const reports=await Promise.all(names.filter(n=>n.endsWith('.json')&&valid(n.slice(0,-5))).map(n=>read(n.slice(0,-5))));return reports.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(r=>({id:r.id,createdAt:r.createdAt,state:r.state,mode:r.mode,total:r.total,completed:r.results.length,failed:r.results.filter(x=>x.state==='failed').length}));}
 return {save,read,list,summary};
}
