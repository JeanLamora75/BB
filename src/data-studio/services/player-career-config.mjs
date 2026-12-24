import {readFile,open,rename,unlink,lstat} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {withGenerationReferenceLock} from './generation-reference-lock.mjs';
import {ranks} from '../../player-lifecycle/progression.mjs';
import {defaultPayrollConfig,validatePayrollConfig} from '../../player-lifecycle/payroll.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const sum=a=>a.reduce((s,n)=>s+n,0);
export function validateCareerConfig(c){
 if(exact(c,['levels','eventWeights','eventOrder','reputation']))c={...c,secondary:{"catchBase":10,"catchCap":90,"knockoutBase":5,"knockoutCap":80,"ejectionPercent":3,"killPercent":2}};
 if(exact(c,['levels','eventWeights','eventOrder','reputation','secondary']))c={...c,payroll:{...defaultPayrollConfig}};
 if(!exact(c,['levels','eventWeights','eventOrder','reputation','secondary','payroll'])||!Array.isArray(c.levels)||c.levels.length!==7)fail('Configuration de carrière invalide');
 for(const [i,l] of c.levels.entries()){
  if(!exact(l,['id','weight','matches','age','sequelaPercent'])||l.id!==ranks[i]||!integer(l.weight,0,1000)||!integer(l.sequelaPercent,0,100))fail('Niveau de carrière invalide');
  for(const [k,min,max] of [['matches',i===0?0:1,2000],['age',20,34]]){
   const v=l[k];if(!exact(v,['min','max'])||!integer(v.min,min,max)||!integer(v.max,v.min,max))fail('Plage invalide : '+k);
  }
 }
 if(sum(c.levels.map(l=>l.weight))!==1000)fail('La distribution doit totaliser 100 %');
 if(JSON.stringify(c.eventOrder)!==JSON.stringify(['completions','interceptions','casualties','touchdowns','mvp_awards']))fail('Ordre des événements invalide');
 if(!c.eventWeights||typeof c.eventWeights!=='object'||Array.isArray(c.eventWeights)||!Object.hasOwn(c.eventWeights,'lineman'))fail('Pondérations manquantes');
 for(const [id,w] of Object.entries(c.eventWeights)){
  if(!/^[a-z][a-z0-9_-]*$/.test(id)||!Array.isArray(w)||w.length!==5||!w.every(n=>integer(n,0,100))||sum(w)!==100)fail('Pondérations invalides : '+id);
  if(!w.slice(0,4).some(Boolean))fail('Un événement hors MVP est nécessaire : '+id);
 }
 if(!exact(c.reputation,['touchdowns','interceptions','casualties','mvp_awards'])||!Object.values(c.reputation).every(n=>integer(n,0,100)))fail('Réputation invalide');
 if(!exact(c.secondary,["catchBase","catchCap","knockoutBase","knockoutCap","ejectionPercent","killPercent"])||!Object.values(c.secondary).every(n=>integer(n,0,100))||c.secondary.catchBase>c.secondary.catchCap||c.secondary.knockoutBase>c.secondary.knockoutCap)fail('Statistiques secondaires invalides');
 try{validatePayrollConfig(c.payroll);}catch(error){fail('Paramètres salariaux invalides : '+error.message);}
 return c;
}
export function createCareerConfigStore(base=new URL('../../../',import.meta.url)){
 const file=new URL('data/references/player_career.json',base);
 const digest=b=>createHash('sha256').update(b).digest('hex');
 async function list(){
  const stat=await lstat(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1)fail('Référentiel non sécurisé',409);
  const bytes=await readFile(file);
  return {config:validateCareerConfig(JSON.parse(bytes)),revision:digest(bytes)};
 }
 async function save(config,revision){
  return withGenerationReferenceLock(async()=>{
   config=validateCareerConfig(config);
   if((await list()).revision!==revision)fail('Référentiel modifié : rechargez avant de sauvegarder',409);
   const tmp=new URL('data/references/.player-career-'+randomUUID()+'.tmp',base);
   const bytes=Buffer.from(JSON.stringify(config,null,2)+'\n');
   try{
    const handle=await open(tmp,'wx',0o600);try{await handle.writeFile(bytes);await handle.sync();}finally{await handle.close();}
    if((await list()).revision!==revision)fail('Référentiel modifié : rechargez avant de sauvegarder',409);
    await rename(tmp,file);
   }finally{await unlink(tmp).catch(()=>{});}
   return {config,revision:digest(bytes)};
  });
 }
 return {list,save};
}
export const careerConfigStore=createCareerConfigStore();
