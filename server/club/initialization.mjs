import {randomUUID,randomInt} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {drawClubComposition,validateClubConfig} from './config.mjs';
import {prepareClubRoster} from './roster.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const ensure=(value,message,status)=>{if(!value)fail(message,status);};
const pick=items=>{ensure(Array.isArray(items)&&items.length,'Catalogue indisponible',503);return items[randomInt(items.length)];};
export function validateFoundation(input){
 ensure(input&&Object.keys(input).length===3&&['managerName','race','destinationId'].every(k=>Object.hasOwn(input,k)),'Paramètres invalides');
 const managerName=typeof input.managerName==='string'?input.managerName.normalize('NFC').trim():'';
 ensure(managerName.length>=1&&managerName.length<=100&&!/[\p{Cc}\p{Cf}]/u.test(managerName),'Nom du manager invalide');
 ensure(['human','elf','dwarf','orc'].includes(input.race)&&typeof input.destinationId==='string'&&/^BB-D[0-9]{4,10}$/.test(input.destinationId),'Race ou village invalide');
 return {managerName,race:input.race,destinationId:input.destinationId};
}
export async function makeClubIdentity(village){
 const c=JSON.parse(await readFile(new URL('../../assets/teams/banners/catalogue.json',import.meta.url),'utf8'));
 const animal=pick(['Faucons','Loups','Béliers','Corbeaux','Sangliers','Bisons','Lynx']);
 const name=`Les ${animal} de ${village.label}`;
 const colors=pick([['#263340','#B49A65'],['#913E35','#F0E9DA'],['#536B4B','#B49A65'],['#87684D','#F0E9DA']]);
 return {clubId:randomUUID(),managerId:randomUUID(),name,shortName:(animal[0]+village.label.replace(/[^\p{L}\p{N}]/gu,'').slice(0,2)).toUpperCase(),primaryColor:colors[0],secondaryColor:colors[1],bannerConfig:{shape:pick(c.shapes).id,motif:pick(c.motifs).id,emblem:pick(c.emblems).id,primary:colors[0],secondary:colors[1]}};
}
// All writes are delegated to a repository scoped to the session account.
// A database session lock, not a transaction, covers slow portrait I/O.
export function createClubInitialization({repository,prepare=prepareClubRoster,identity=makeClubIdentity,portraits}){
 const status=async(account)=>{
  const job=await repository.get(account);
  if(job)return {state:job.state,...(job.state==='completed'?{club:await repository.club(account)}:{progress:{players:job.draft?.players.length??0,portraits:Object.keys(job.proofs??{}).length}})};
  const club=await repository.club(account);if(club)return {state:'completed',club};
  const config=await repository.config();return {state:'new',config:{size:config.size,treasury:config.resources.treasury,creationCost:config.creationCost,races:config.races},destinations:await repository.destinations()};
 };
 return {status,async artwork(account,kind,id){
  const job=await repository.get(account);if(job?.state!=='completed')return null;
  const {bannerImage,cachedPortrait}=await import('./artwork.mjs');
  if(kind==='banner')return bannerImage(job.identity.bannerConfig);
  const p=job.draft?.players.find(p=>p.id===id);return p&&job.proofs?.[id]?cachedPortrait(p,job.proofs[id]):null;
 },async start(account,input){
  return repository.exclusive(async repo=>{
   let job=await repo.get(account);
   if(job?.state==='completed'||await repo.club(account))return {state:'completed',club:await repo.club(account)};
   if(!job){
    const selected=validateFoundation(input),config=validateClubConfig(await repo.config());
    const village=(await repo.destinations()).find(d=>d.id===selected.destinationId&&d.category==='P');ensure(village,'Choisir un village admissible');
    const composition=drawClubComposition(config,selected.race);
    job=await repo.reserve(account,{id:randomUUID(),...selected,config,composition,identity:await identity(village)});
   }else if(input!==null){
    const selected=validateFoundation(input);ensure(selected.managerName===job.manager_name&&selected.race===job.race_id&&selected.destinationId===job.destination_id,'La demande existe déjà. Reprendre sans changer les choix.',409);
   }
   try{
    await repo.state(account,'generating');
    if(!job.draft){
     const draft=await prepare(job.config,job.race_id,{db:repo.db,composition:job.composition});
     await repo.draft(account,draft);job.draft=draft;
    }
    const graphic=await portraits.open(repo.db,job);
    try{
     job.proofs??={};
     for(const player of job.draft.players){
      if(!player.portrait_config){player.portrait_config=await graphic.generate(player);await repo.draft(account,job.draft);}
      let proof=job.proofs[player.id];
      if(!proof||!await graphic.verify(player,proof)){
       proof=await graphic.finalize(player);job.proofs[player.id]=proof;await repo.proofs(account,job.proofs);
      }
     }
     ensure(job.draft.players.length===job.config.size&&Object.keys(job.proofs).length===job.config.size,'Effectif incomplet',503);
     for(const p of job.draft.players)ensure(await graphic.verify(p,job.proofs[p.id]),'Portrait non conforme',503);
     await graphic.checkReferences();
     await repo.complete(account);
    }finally{try{await graphic.close();}catch{}}
   }catch(e){await repo.state(account,'failed',String(e.code??e.message??'GENERATION_FAILED').slice(0,160));return {state:'failed'};}
   return {state:'completed',club:await repo.club(account)};
  });
 }};
}
