import {commitPopulationPlace} from './world-population-place-commit.mjs';
import {commitPopulationBot} from './world-population-bot-commit.mjs';
export function selectPopulationEntries(preview,input){
 const categories=['all','places','bots'];if(!categories.includes(input.category))throw Object.assign(Error('Catégorie invalide'),{status:400});
 const entries=[...(input.category==='bots'?[]:(preview.prepared?.proposals??[]).map(p=>({kind:'place',id:p.id,locality:p.destination_id,name:p.name,proposal:p}))),...(input.category==='places'?[]:(preview.bots?.proposals??[]).map(p=>({kind:'bot',id:p.clubId,locality:p.homeDestinationId,name:p.name,proposal:p})))];
 return entries.filter(e=>!e.proposal.excluded&&(!input.locality||e.locality===input.locality)&&(!input.id||e.id===input.id));
}
export async function runPopulationValidation(db,entries,job,{place=commitPopulationPlace,bot=commitPopulationBot}={}){
 for(const entry of entries){
  job.current=entry.name;
  try{const result=await (entry.kind==='place'?place:bot)(db,entry.proposal);job.results.push({id:entry.id,kind:entry.kind,locality:entry.locality,name:entry.name,state:result.replayed?'replayed':'created'});}
  catch(e){job.results.push({id:entry.id,kind:entry.kind,locality:entry.locality,name:entry.name,state:'failed',error:e.status?e.message:(e.code??'Échec interne')});}
 }
 job.current=null;job.state='finished';
}
