import {randomUUID,randomInt} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {drawClubComposition,validateClubConfig} from './config.mjs';
import {prepareClubRoster} from './roster.mjs';
import {diagnosticCode,publicDiagnostic} from './diagnostics.mjs';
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
export const normalizeClubName=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/^the\s+/,'').replace(/[^a-z0-9]/g,'');
export function selectClubName(racial,generic,used,draw=randomInt){
 const taken=new Set(used.filter(n=>typeof n==='string').map(normalizeClubName));
 for(const library of [racial,generic]){
  const available=library.filter(n=>typeof n==='string'&&n.trim()&&!taken.has(normalizeClubName(n)));
  if(available.length)return available[draw(available.length)];
 }
 fail('Référentiels de noms de clubs épuisés',503);
}
export async function makeClubIdentity(village,race,used=[]){
 ensure(['human','elf','dwarf','orc'].includes(race),'Race invalide');
 const [racial,generic]=await Promise.all([race,'generic'].map(async key=>JSON.parse(await readFile(new URL('../../data/population/names/teams/'+key+'.json',import.meta.url),'utf8'))));
 const c=JSON.parse(await readFile(new URL('../../assets/teams/banners/catalogue.json',import.meta.url),'utf8'));
 const name=selectClubName(racial,generic,used);
 return buildClubIdentity(name,c);
}
export function buildClubIdentity(name,c,{bot=false}={}){
 const colors=pick([['#263340','#B49A65'],['#913E35','#F0E9DA'],['#536B4B','#B49A65'],['#87684D','#F0E9DA']]);
 return {clubId:randomUUID(),managerId:bot?null:randomUUID(),name,shortName:name.replace(/[^a-z0-9]/gi,'').slice(0,3).toUpperCase(),primaryColor:colors[0],secondaryColor:colors[1],bannerConfig:{shape:pick(c.shapes).id,motif:pick(c.motifs).id,emblem:pick(c.emblems).id,primary:colors[0],secondary:colors[1]}};
}
// All writes are delegated to a repository scoped to the session account.
// A database session lock, not a transaction, covers slow portrait I/O.
export function createClubInitialization({repository,prepare=prepareClubRoster,identity=makeClubIdentity,portraits}){
 const presentJob=async(repo,account,job)=>({state:job.state,...(job.state==='completed'?{club:await repo.club(account)}:{
  progress:{players:job.draft?.players.length??0,portraits:Object.keys(job.proofs??{}).length},
  ...(job.state==='failed'?{diagnostic:publicDiagnostic(job.diagnostic)}:{})
 })});
 const status=async(account)=>{
  const job=await repository.get(account);
  if(job)return presentJob(repository,account,job);
  const club=await repository.club(account);if(club)return {state:'completed',club};
  const config=await repository.config();return {state:'new',config:{size:config.size,treasury:config.resources.treasury,creationCost:config.creationCost,races:config.races},destinations:await repository.destinations()};
 };
 return {status,async artwork(account,kind,id,profile){
  const job=await repository.get(account);if(job?.state!=='completed')return null;
  const {bannerImage,cachedPortrait}=await import('./artwork.mjs');
  if(kind==='banner'||kind==='emblem')return bannerImage(job.identity.bannerConfig,{emblemOnly:kind==='emblem'});
  const p=job.draft?.players.find(p=>p.id===id);if(!p||!job.proofs?.[id])return null;
  const context=await repository.portraitContext(account,id);if(!context)return null;
  return cachedPortrait(p,job.proofs[id],profile,{...context,helmet_visible:'0'});
 },async start(account,input){
  return repository.exclusive(async repo=>{
   let job=await repo.get(account);
   if(job?.state==='completed'||await repo.club(account))return {state:'completed',club:await repo.club(account)};
   if(!job){
    const selected=validateFoundation(input),config=validateClubConfig(await repo.config());
    const village=(await repo.destinations()).find(d=>d.id===selected.destinationId&&d.category==='P');ensure(village,'Choisir un village admissible');
    const composition=drawClubComposition(config,selected.race);
    job=await repo.reserve(account,{id:randomUUID(),...selected,config,composition,identity:await identity(village,selected.race,repo.usedClubNames?await repo.usedClubNames():[])});
   }else if(input!==null){
    const selected=validateFoundation(input);ensure(selected.managerName===job.manager_name&&selected.race===job.race_id&&selected.destinationId===job.destination_id,'La demande existe déjà. Reprendre sans changer les choix.',409);
   }
   let phase='CLUB_PERSISTENCE_FAILED';
   try{
    await repo.state(account,'generating');
    if(!job.draft){
     phase='ROSTER_PREPARATION_FAILED';
     const draft=await prepare(job.config,job.race_id,{db:repo.db,composition:job.composition});
     phase='CLUB_PERSISTENCE_FAILED';
     await repo.draft(account,draft);job.draft=draft;
    }
    phase='PORTRAIT_OPEN_FAILED';
    const graphic=await portraits.open(repo.db,job);
    try{
     job.proofs??={};
     for(const player of job.draft.players){
      if(!player.portrait_config){phase='PORTRAIT_GENERATION_FAILED';player.portrait_config=await graphic.generate(player);phase='CLUB_PERSISTENCE_FAILED';await repo.draft(account,job.draft);}
      phase='COMPOSITION_FAILED';
      let proof=job.proofs[player.id];
      if(!proof||!await graphic.verify(player,proof)){
       proof=await graphic.finalize(player);job.proofs[player.id]=proof;phase='CLUB_PERSISTENCE_FAILED';await repo.proofs(account,job.proofs);
      }
     }
     phase='COMPOSITION_FAILED';
     ensure(job.draft.players.length===job.config.size&&Object.keys(job.proofs).length===job.config.size,'Effectif incomplet',503);
     for(const p of job.draft.players)ensure(await graphic.verify(p,job.proofs[p.id]),'Portrait non conforme',503);
     phase='PORTRAIT_OPEN_FAILED';
     await graphic.checkReferences();
     phase='CLUB_PERSISTENCE_FAILED';
     await repo.complete(account);
    }finally{try{await graphic.close();}catch{}}
   }catch(e){
    const code=diagnosticCode(e,phase);
    console.warn('[BB-CLUB] '+code);
    await repo.state(account,'failed',code);
    return presentJob(repo,account,await repo.get(account));
   }
   return {state:'completed',club:await repo.club(account)};
  });
 }};
}
