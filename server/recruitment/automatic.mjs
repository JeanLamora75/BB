export function startRecruitmentMonitor(market,{intervalMs=60000,onError=error=>console.error('Recruitment:',error)}={}){
 let stopped=false,running=false,inFlight=Promise.resolve();
 async function scan(){
  for(const raceId of await market.listRaceIds()){
   if(stopped)break;
   try{await market.refresh(raceId);}catch(error){onError(error);}
  }
 }
 function tick(){
  if(stopped||running)return;
  running=true;inFlight=scan().catch(onError).finally(()=>{running=false;});
 }
 const timer=setInterval(tick,intervalMs);timer.unref();tick();
 return async()=>{stopped=true;clearInterval(timer);await inFlight;};
}
