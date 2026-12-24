import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {placeTypes} from './places-core.mjs';
import {defaultClubConfig} from '../../../server/club/config.mjs';
import {ranks} from '../../player-lifecycle/progression.mjs';
const files={population:new URL('../../../data/population/profiles/population.json',import.meta.url),power:new URL('../../../data/population/profiles/power.json',import.meta.url)};
const races=Object.keys(defaultClubConfig().races);
const types=placeTypes.map(t=>t.code);
const fail=message=>{throw Object.assign(Error(message),{status:400});};
const check=(ok,message)=>{if(!ok)fail(message);};
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const integer=(v,min)=>Number.isSafeInteger(v)&&v>=min;
function range(v,min){return integer(v?.min,min)&&integer(v?.max,v.min);}
export function validateProfiles(kind,rows,powerIds=[]){
 check(Object.hasOwn(files,kind)&&Array.isArray(rows)&&rows.length>0,'Liste de profils requise');
 const ids=new Set();
 for(const p of rows){
  check(p&&typeof p.id==='string'&&/^[a-z][a-z0-9_-]{0,79}$/.test(p.id)&&!ids.has(p.id)&&typeof p.label==='string'&&p.label.trim(),'Identifiant ou libellé invalide');ids.add(p.id);
  if(kind==='power'){check((keys(p,['id','label','malePercent'])||keys(p,['id','label','malePercent','careerRank']))&&['none','random',...ranks].includes(p.careerRank??'none')&&integer(p.malePercent,0)&&p.malePercent<=100,'Paramètres sportifs invalides');continue;}
  check(keys(p,['id','label','places','bots'])&&keys(p.places,types),'Types de lieux invalides');
  for(const type of types){const v=p.places[type],mandatory=['stadium','tavern'].includes(type);check(keys(v,['min','max','probability'])&&range(v,mandatory?1:0)&&integer(v.probability,0)&&v.probability<=100&&(!mandatory||v.probability===100),'Objectif invalide : '+type);}
  const v=p.bots;check(keys(v,['min','max','raceWeights','powerProfile'])&&range(v,1)&&keys(v.raceWeights,races)&&Object.values(v.raceWeights).every(x=>integer(x,0))&&Object.values(v.raceWeights).some(x=>x>0)&&powerIds.includes(v.powerProfile),'Objectif BOT ou profil sportif invalide');
 }
 return structuredClone(kind==='power'?rows.map(p=>({...p,careerRank:p.careerRank??'none'})):rows);
}
async function raw(kind){return JSON.parse(await readFile(files[kind],'utf8'));}
export async function readPopulationProfiles(){const power=validateProfiles('power',await raw('power'));const population=validateProfiles('population',await raw('population'),power.map(p=>p.id));return {population,power};}
let tail=Promise.resolve();
export function writePopulationProfiles(kind,rows){
 const job=tail.then(async()=>{check(Object.hasOwn(files,kind),'Type de profil inconnu');const current=await readPopulationProfiles();const next={...current,[kind]:rows};const power=validateProfiles('power',next.power);const population=validateProfiles('population',next.population,power.map(p=>p.id));const file=files[kind],tmp=new URL(file.href+'.'+randomUUID()+'.tmp');try{await writeFile(tmp,JSON.stringify(kind==='power'?power:population,null,2)+'\n',{flag:'wx'});await rename(tmp,file);}finally{await unlink(tmp).catch(()=>{});}return {population,power};});tail=job.catch(()=>{});return job;
}
