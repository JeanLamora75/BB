import {loadLocalization} from './localization.mjs';
import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
export const libraries=Object.freeze(['establishments/stadium','establishments/tavern','establishments/shop','establishments/healer','establishments/customization','teams/generic','teams/human','teams/elf','teams/dwarf','teams/orc']);
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export function normalizeName(value){return value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/^the\s+/,'').replace(/[^a-z0-9]/g,'');}
export function validateNames(rows){
 if(!Array.isArray(rows))fail('Tableau JSON de noms requis');
 const seen=new Set();
 return rows.map(value=>{
  if(typeof value!=='string'||!value.trim()||/[\p{Cc}]/u.test(value)||!normalizeName(value.trim()))fail('Nom invalide');
  const name=value.trim(),key=normalizeName(name);
  if(seen.has(key))fail('Doublon : '+name);
  seen.add(key);return name;
 });
}
function fileFor(id){if(!libraries.includes(id))fail('Référentiel inconnu');return new URL('../../../data/population/names/'+id+'.json',import.meta.url);}
const revision=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
export async function readNames(id){const names=validateNames(JSON.parse(await readFile(fileFor(id),'utf8')));return {id,names,revision:revision(names)};}
export async function listNames(){return Promise.all(libraries.map(readNames));}
function distance(a,b){let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));prev=next;}return prev[b.length];}
export function similarNames(name,candidates){const key=normalizeName(name);return candidates.filter(other=>{const k=normalizeName(other);return k!==key&&Math.min(k.length,key.length)>=5&&Math.abs(k.length-key.length)<=2&&distance(k,key)<=Math.max(1,Math.floor(Math.max(k.length,key.length)*0.12));});}
let tail=Promise.resolve();
export function writeNames(id,rows,expectedRevision){
 const job=tail.then(async()=>{
  const current=await readNames(id);
  if(current.revision!==expectedRevision)fail('Référentiel modifié : rechargez avant de sauvegarder',409);
  const names=validateNames(rows),other=await listNames();
  const used=new Set(other.filter(x=>x.id!==id).flatMap(x=>x.names.map(normalizeName)));
  for(const name of names)if(used.has(normalizeName(name)))fail('Doublon dans un autre référentiel : '+name);
  const file=fileFor(id),tmp=new URL(file.href+'.'+randomUUID()+'.tmp');
  try{await writeFile(tmp,JSON.stringify(names,null,2)+'\n',{flag:'wx'});await rename(tmp,file);}finally{await unlink(tmp).catch(()=>{});}
  return {id,names,revision:revision(names)};
 });tail=job.catch(()=>{});return job;
}

export function nameAvailability(lists,existing,unresolved=0){
 const used=new Set(existing.filter(x=>typeof x==='string').map(normalizeName));
 return {unresolved,libraries:lists.map(lib=>{const usedNames=lib.names.filter(n=>used.has(normalizeName(n)));return {id:lib.id,usedNames,used:usedNames.length,available:lib.names.length-usedNames.length};})};
}
export async function populationNameAvailability(db){
 const [lists,places,clubs,bundle]=await Promise.all([listNames(),db.query('SELECT DISTINCT name_key FROM public.places'),db.query('SELECT DISTINCT name FROM bb_game.clubs'),loadLocalization()]);
 const english=bundle.catalogs.get('en');
 if(!english)throw Error('Catalogue anglais indisponible');
 const names=clubs.rows.map(r=>r.name);let unresolved=0;
 for(const row of places.rows){const name=english.get(row.name_key);if(typeof name==='string'&&name.trim())names.push(name);else unresolved++;}
 return nameAvailability(lists,names,unresolved);
}
