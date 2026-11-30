import {campaignPlan,runCampaignCase} from '/dist/lab/campaign.js';
let running=false;
self.onmessage=async({data})=>{
 if(running)return;running=true;
 try{
  const plan=campaignPlan(data.request);
  for(const c of plan.cases)self.postMessage({type:'result',result:await runCampaignCase(c)});
  self.postMessage({type:'complete'});
 }catch(e){self.postMessage({type:'error',error:String(e)});}
 finally{running=false;}
};
