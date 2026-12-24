import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const root=new URL('../',import.meta.url);
const domains={races:'races',positions:'positions',skills:'skills',player_profiles:'profiles',injuries:'injuries'};
export const translationId=id=>id.toLowerCase().replaceAll('-','_');
const requireValid=(ok,message)=>{if(!ok)throw Error(message);};
const keys=(obj,expected)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(',')===expected.split(',').sort().join(',');
export function validateMorphology(morphology){
 requireValid(keys(morphology,'male,female'),'morphology: male, female required');
 for(const sex of ['male','female']){
  requireValid(keys(morphology[sex],'height_cm,weight_kg'),sex+': height_cm, weight_kg required');
  for(const metric of ['height_cm','weight_kg']){
   const r=morphology[sex][metric],label=sex+'.'+metric;
   requireValid(keys(r,'min,mean,max'),label+': min, mean, max required');
   requireValid(['min','mean','max'].every(k=>Number.isSafeInteger(r[k])&&r[k]>0),label+': positive integers required');
   requireValid(r.min<=r.mean&&r.mean<=r.max,label+': min <= mean <= max required');
  }
 }
 return morphology;
}
export function validateSharedReferences(data){
 const ids={};
 for(const [name,field] of Object.entries(domains)){
  const c=data[name];
  requireValid(keys(c,'schemaVersion,'+field)&&c.schemaVersion===1&&Array.isArray(c[field])&&c[field].length>0,'Invalid catalogue: '+name);
  const seen=new Set(),normalized=new Set();
  for(const entry of c[field]){
   const expected=name==='injuries'?'id,durationHours,missNextMatch,niggle,modifier,terminal,availability':name==='races'?'id,morphology':name==='skills'?'id,engineId,category':name==='player_profiles'?'id,race,position,ma,st,ag,av,cost,skills,normalAccess,doubleAccess':'id';
   requireValid((keys(entry,expected)||name==='injuries'&&keys(entry,expected+',severity,durationMatches'))&&typeof entry.id==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(entry.id),'Invalid entry: '+name);
   requireValid(!seen.has(entry.id)&&!normalized.has(translationId(entry.id)),'Duplicate id or translation key: '+entry.id);
   if(name==='races')validateMorphology(entry.morphology);
   seen.add(entry.id);normalized.add(translationId(entry.id));
  }
  ids[name]=seen;
 }
 const injuryIds=["badly_hurt","broken_ribs","groin_strain","gouged_eye","broken_jaw","fractured_arm","fractured_leg","smashed_hand","pinched_nerve","damaged_back","smashed_knee","smashed_hip","smashed_ankle","serious_concussion","fractured_skull","broken_neck","smashed_collar_bone","dead"];
 requireValid(injuryIds.every(id=>ids.injuries.has(id)),'Invalid historical injury ids');
 for(const injury of data.injuries.injuries){
  if(Object.hasOwn(injury,'severity')){
   requireValid(['light','moderate','severe','fatal'].includes(injury.severity),'Invalid injury severity: '+injury.id);
   requireValid(injury.durationMatches===null||Number.isSafeInteger(injury.durationMatches)&&injury.durationMatches>=0,'Invalid match duration: '+injury.id);
   requireValid(injury.durationHours===null||injury.durationMatches===null,'Conflicting injury durations: '+injury.id);
  }else requireValid(injuryIds.includes(injury.id),'Missing injury classification: '+injury.id);
  requireValid(injury.durationHours===null||Number.isSafeInteger(injury.durationHours)&&injury.durationHours>=0,'Invalid injury duration: '+injury.id);
  requireValid(['missNextMatch','niggle','terminal'].every(k=>typeof injury[k]==='boolean')&&typeof injury.availability==='string'&&injury.availability.trim().length>0,'Invalid injury flags: '+injury.id);
  requireValid(injury.modifier===null||keys(injury.modifier,'stat,delta')&&['ma','st','ag','av'].includes(injury.modifier.stat)&&Number.isSafeInteger(injury.modifier.delta),'Invalid injury modifier: '+injury.id);
 }
 const numeric=new Set();
 for(const skill of data.skills.skills){
  requireValid(Number.isInteger(skill.engineId)&&skill.engineId>=0&&skill.engineId<64&&!numeric.has(skill.engineId),'Invalid engineId: '+skill.id);
  requireValid(['G','A','S','P','M','E'].includes(skill.category),'Invalid skill category: '+skill.id);
  numeric.add(skill.engineId);
 }
 for(const p of data.player_profiles.profiles){
  requireValid([p.normalAccess,p.doubleAccess].every(a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(c=>['G','A','S','P','M'].includes(c)))&&p.normalAccess.every(c=>!p.doubleAccess.includes(c)),'Invalid skill access: '+p.id);
  requireValid(ids.races.has(p.race)&&ids.positions.has(p.position),'Unknown race or position: '+p.id);
  requireValid(['ma','st','ag','av','cost'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0),'Invalid numeric profile: '+p.id);
  requireValid(Array.isArray(p.skills)&&new Set(p.skills).size===p.skills.length&&p.skills.every(s=>ids.skills.has(s)),'Invalid profile skills: '+p.id);
 }
 return data;
}
export async function loadSharedReferences(base=root){
 const data=Object.fromEntries(await Promise.all(Object.keys(domains).map(async name=>[name,JSON.parse(await readFile(new URL('data/references/'+name+'.json',base),'utf8'))])));
 return validateSharedReferences(data);
}
export function renderEngineReferences(catalogs){
 return "// Generated by scripts/shared-references.mjs; do not edit.\nexport const SKILL_IDS = "+JSON.stringify(Object.fromEntries(catalogs.skills.skills.map(s=>[s.id,s.engineId])),null,2)+" as const;\nexport const PLAYER_PROFILES = "+JSON.stringify(Object.fromEntries(catalogs.player_profiles.profiles.map(({id,...p})=>[id,p])),null,2)+" as const;\n" ;
}
export async function checkInitialTranslations(data,base=root){
 for(const lang of ['en','fr'])for(const [name,field] of Object.entries(domains)){
  const dict=JSON.parse(await readFile(new URL('locales/'+lang+'/'+name+'.json',base),'utf8'));
  for(const {id} of data[name][field]){
   const entry=dict[translationId(id)];
   requireValid(typeof entry?.name==='string'&&entry.name.trim().length>0,'Missing translation: '+lang+'/'+name+'/'+id);
  }
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const data=await loadSharedReferences();
 await checkInitialTranslations(data);
 const target=new URL('src/shared-references.generated.ts',root),expected=renderEngineReferences(data);
 if(process.argv.includes('--check')){
  requireValid(await readFile(target,'utf8')===expected,'Generated references out of date; run node scripts/shared-references.mjs');
 }else await writeFile(target,expected,'utf8');
}
