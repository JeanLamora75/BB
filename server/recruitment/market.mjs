import {randomInt} from 'node:crypto';
function sample(values,count,random=randomInt){
 const copy=[...values],n=Math.min(count,copy.length);
 for(let i=0;i<n;i++){const j=i+random(copy.length-i);[copy[i],copy[j]]=[copy[j],copy[i]];}
 return copy.slice(0,n);
}
export function createRecruitmentMarket({storage,repository,listRaceIds,clock=Date.now,random=randomInt,processReplacements}){
 async function refresh(raceId,{administrative=false,force=false,periodChangedAt=null}={}){
  if(!(await listRaceIds()).includes(raceId))throw Error('Race inconnue');
  return repository.withRaceLock(raceId,async db=>{
   const config=await storage.readConfig();
   let previous=await storage.readRace(raceId);
   let pendingCount=0;
   if(previous&&processReplacements&&!administrative){const processed=await processReplacements(raceId,db,previous);previous=processed.state;pendingCount=processed.pendingCount;}
   if(previous&&administrative){
    const {rows}=await db.client.query('SELECT * FROM bb_game.list_recruitment_obligations($1)',[raceId]);
    pendingCount=rows.filter(o=>previous.replacements?.[o.club_id+':'+o.command_id]?.status!=='completed').length;
   }
   const targetSize=Math.max(0,config.size-pendingCount);
   const free=[...new Set(await db.freeIds())],available=new Set(free),now=clock();
   const stamp=config.periodChangedAt??periodChangedAt;
   const periodChanged=previous&&stamp!==null&&stamp!==undefined&&previous.periodChangedAt!==stamp;
   const deadline=periodChanged?stamp+config.renewalHours*3600000:Date.parse(previous?.nextRenewalAt);
   const due=!previous||(!pendingCount&&(force||(!administrative&&now>=deadline)));
   let ids=(previous?.playerIds??[]).filter(id=>available.has(id));
   if(ids.length>targetSize)ids=sample(ids,targetSize,random);
   if(due&&previous&&!pendingCount){
    const outside=free.filter(id=>!ids.includes(id)&&!previous.playerIds.includes(id));
    const count=Math.min(ids.length,Math.ceil(config.size*config.renewalPercent/100),outside.length);
    const removed=new Set(sample(ids,count,random));
    ids=ids.filter(id=>!removed.has(id));
    ids.push(...sample(outside,count,random));
   }
   const selected=new Set(ids);
   const candidates=free.filter(id=>!selected.has(id)&&(!due||!previous||!previous.playerIds.includes(id)));
   ids.push(...sample(candidates,targetSize-ids.length,random));
   const lastRenewalAt=due?new Date(now).toISOString():previous.lastRenewalAt;
   const nextRenewalAt=due?new Date(now+config.renewalHours*3600000).toISOString():periodChanged?new Date(deadline).toISOString():previous.nextRenewalAt;
   const changed=!previous||due||periodChanged||nextRenewalAt!==previous.nextRenewalAt||ids.length!==previous.playerIds.length||ids.some((id,i)=>id!==previous.playerIds[i]);
   const state={...previous,raceId,playerIds:ids,lastRenewalAt,nextRenewalAt,revision:(previous?.revision??0)+(changed?1:0)};
   if(stamp!==null&&stamp!==undefined)state.periodChangedAt=stamp;
   if(changed)await storage.writeRace(raceId,state);
   return {...state,pendingCount,freeCount:free.length,shortage:Math.max(0,config.size-ids.length)};
  });
 }
 return {refresh,listRaceIds};
}
