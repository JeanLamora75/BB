// Player IDs are mapped to sides by the caller, using the match roster.
export function rerollMetrics(events,side,owner){
 if(side!==0&&side!==1)throw new Error('Invalid side');
 const result={skill:0,teamDice:0,teamBlock:0,team:0,successfulDice:0,failedDice:0,unknownDiceOutcome:0,byCheck:Object.create(null),acceptedFailedDice:0,decisions:{total:0,declined:0,team:0,skill:0,availableRefused:0,availableRefusedChanceSum:0,availableRefusedChanceSamples:0,normal:0,bonus:0,byReason:Object.create(null),byCheck:Object.create(null)}};
 let active=null;
 const pending=new Map();
 for(const {type,data:d} of events){
  if(type==='turn-start'||type==='bonus-start'){active=d.side;pending.clear();}
  if(['turn-end','bonus-end','stat-contract'].includes(type)){active=null;pending.clear();}
  if(type==='dice-roll'){pending.set(d.player,{check:d.check,required:d.required});}
  const actor=owner(d.player);
  if(type==='ai-retry-decision'&&d.side===side){
   const m=result.decisions;
   m.total++;
   if(d.bonus===true)m.bonus++;else m.normal++;
   if(d.decision==='decline')m.declined++;
   else if(d.decision==='team')m.team++;
   else if(d.decision==='skill')m.skill++;
   const reason=typeof d.reason==='string'?d.reason:'unknown';
   const check=typeof d.check==='string'?d.check:'unknown';
   m.byReason[reason]=(m.byReason[reason]??0)+1;
   const c=m.byCheck[check]??(m.byCheck[check]={total:0,byReason:Object.create(null)});
   c.total++;c.byReason[reason]=(c.byReason[reason]??0)+1;
   if(d.decision==='decline'&&['insufficient_gain','strategic_reserve'].includes(reason)){
    m.availableRefused++;
    if(Number.isFinite(d.chance)&&d.chance>=0&&d.chance<=1){m.availableRefusedChanceSum+=d.chance;m.availableRefusedChanceSamples++;}
   }
  }
  if(type==='dice-accepted'){
   const prior=pending.get(d.player);
   if(actor===side&&prior?.check===d.check&&Number.isFinite(prior?.required)&&Number.isFinite(d.roll)&&d.roll<prior.required)result.acceptedFailedDice++;
   pending.delete(d.player);
  }
  if(type==='block-reroll'&&(actor===side||(actor==null&&active===side))){result.teamBlock++;result.team++;}
  if(type!=='dice-reroll'||actor!==side)continue;
  pending.delete(d.player);
  if(d.source==='skill')result.skill++;
  else if(d.source==='team'){result.teamDice++;result.team++;}
  else continue;
  const check=typeof d.check==='string'?d.check:'unknown';
  result.byCheck[check]=(result.byCheck[check]??0)+1;
  if(!Number.isFinite(d.roll)||!Number.isFinite(d.required))result.unknownDiceOutcome++;
  else if(d.roll>=d.required)result.successfulDice++;
  else result.failedDice++;
 }
 return result;
}
