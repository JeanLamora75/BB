import {validateMarketConfig} from './config.mjs';

export function createRecruitmentAdmin({storage,repository,market,clock=Date.now}){
 let tail=Promise.resolve();
 const serialize=fn=>{const job=tail.then(fn);tail=job.catch(()=>{});return job;};
 async function diagnostics(){
  const config=await storage.readConfig(),races=[];
  for(const raceId of await market.listRaceIds()){
   try{
    races.push(await repository.withRaceLock(raceId,async db=>{
     const state=await storage.readRace(raceId),free=new Set(await db.freeIds());
     const {rows}=await db.client.query('SELECT * FROM bb_game.list_recruitment_obligations($1)',[raceId]);
     const proposed=(state?.playerIds??[]).filter(id=>free.has(id)).length;
     return {raceId,free:free.size,proposed,pending:rows.filter(o=>state?.replacements?.[o.club_id+':'+o.command_id]?.status!=='completed').length,lastRenewalAt:state?.lastRenewalAt??null,nextRenewalAt:state?.nextRenewalAt??null,revision:state?.revision??0,error:null};
    }));
   }catch(error){races.push({raceId,error:error.code??'RECRUITMENT_DIAGNOSTIC_FAILED'});}
  }
  return {config,races};
 }
 return {
  read:()=>serialize(diagnostics),
  save:input=>serialize(()=>repository.withRaceLock('__configuration__',async()=>{
   const config=validateMarketConfig(input),previous=await storage.readConfig(),savedAt=clock();
   const periodChangedAt=config.renewalHours!==previous.renewalHours?savedAt:previous.periodChangedAt;
   await storage.writeConfig({...config,...(periodChangedAt!==undefined?{periodChangedAt}:{})});
   const failures=[];
   for(const raceId of await market.listRaceIds()){
    try{await market.refresh(raceId,{administrative:true,periodChangedAt:config.renewalHours!==previous.renewalHours?savedAt:null});}
    catch(error){failures.push({raceId,error:error.code??'RECRUITMENT_REFRESH_FAILED'});}
   }
   return {...await diagnostics(),failures};
  })),
  force:raceId=>serialize(async()=>{
   if(!(await market.listRaceIds()).includes(raceId))throw Error('Race inconnue');
   const result=await market.refresh(raceId,{administrative:true,force:true});
   return {...await diagnostics(),deferred:result.pendingCount>0};
  })
 };
}
