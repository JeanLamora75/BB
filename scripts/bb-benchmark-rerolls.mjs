// Player IDs are mapped to sides by the caller, using the match roster.
export function rerollMetrics(events,side,owner){
 if(side!==0&&side!==1)throw new Error('Invalid side');
 const result={skill:0,teamDice:0,teamBlock:0,team:0,successfulDice:0,failedDice:0,unknownDiceOutcome:0,byCheck:Object.create(null),acceptedFailedDice:0,decisions:{total:0,declined:0,team:0,skill:0,availableRefused:0,availableRefusedChanceSum:0,availableRefusedChanceSamples:0,normal:0,bonus:0,byReason:Object.create(null),byCheck:Object.create(null)}};
 result.outcomes={matchedDice:0,matchedBlock:0,successfulDice:0,failedDice:0,unknownDice:0,blockWithoutAttackerDown:0,blockWithAttackerDown:0,unknownBlock:0,unmatchedDecisions:0};
 let active=null,block=null;
 const decisions=new Map();
 const flush=()=>{result.outcomes.unmatchedDecisions+=decisions.size;decisions.clear();if(block){result.outcomes.unknownBlock++;block=null;}};
 const pending=new Map();
 for(const {type,data:d} of events){
  if(type==='turn-start'||type==='bonus-start'){flush();active=d.side;pending.clear();}
  if(['turn-end','bonus-end','stat-contract'].includes(type)){flush();active=null;pending.clear();}
  if(type==='dice-roll'){pending.set(d.player,{check:d.check,required:d.required});}
  const actor=owner(d.player);
  if(type==='ai-retry-decision'&&d.side===side){
   const m=result.decisions;
   m.total++;
   if(d.decision==='team'||d.decision==='skill'){const key=d.player+':'+d.check;if(decisions.has(key))result.outcomes.unmatchedDecisions++;decisions.set(key,d.decision);}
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
  if(type==='block-reroll'&&actor===side&&decisions.get(d.player+':block')==='team'){
   decisions.delete(d.player+':block');result.outcomes.matchedBlock++;if(block)result.outcomes.unknownBlock++;block={player:d.player,selected:false,down:false};
  }
  if(block&&type==='block-selected'&&d.attacker===block.player)block.selected=true;
  if(block&&block.selected&&type==='knockdown'&&d.player===block.player&&d.cause==='block')block.down=true;
  if(block&&block.selected&&type==='turnover'&&d.side===side&&d.cause==='block'){result.outcomes.blockWithAttackerDown++;block=null;}
  if(block&&block.selected&&type==='action-end'&&d.player===block.player){if(block.down)result.outcomes.blockWithAttackerDown++;else result.outcomes.blockWithoutAttackerDown++;block=null;}
  if(type==='dice-accepted'){
   const prior=pending.get(d.player);
   if(actor===side&&prior?.check===d.check&&Number.isFinite(prior?.required)&&Number.isFinite(d.roll)&&d.roll<prior.required)result.acceptedFailedDice++;
   pending.delete(d.player);
  }
  if(type==='block-reroll'&&(actor===side||(actor==null&&active===side))){result.teamBlock++;result.team++;}
  if(type!=='dice-reroll'||actor!==side)continue;
  pending.delete(d.player);
  const key=d.player+':'+d.check;
  if(decisions.get(key)===d.source){decisions.delete(key);result.outcomes.matchedDice++;if(!Number.isFinite(d.roll)||!Number.isFinite(d.required))result.outcomes.unknownDice++;else if(d.roll>=d.required)result.outcomes.successfulDice++;else result.outcomes.failedDice++;}
  if(d.source==='skill')result.skill++;
  else if(d.source==='team'){result.teamDice++;result.team++;}
  else continue;
  const check=typeof d.check==='string'?d.check:'unknown';
  result.byCheck[check]=(result.byCheck[check]??0)+1;
  if(!Number.isFinite(d.roll)||!Number.isFinite(d.required))result.unknownDiceOutcome++;
  else if(d.roll>=d.required)result.successfulDice++;
  else result.failedDice++;
 }
 flush();
 return result;
}
