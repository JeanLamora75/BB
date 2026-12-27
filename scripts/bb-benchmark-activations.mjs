// Observe regulation turns from replay snapshots, without inferring missing activations.
export function activationMetrics(frames,side){
 if(side!==0&&side!==1)throw new Error('Invalid side');
 const turns=new Map();
 for(const {state} of frames){
  const v=state.drive?.view;
  if(!v||v.bonus||v.landing||state.phase!=='turn'||v.side!==side||state.turns[side]<=0)continue;
  const key=state.half+':'+state.turns[side];
  let t=turns.get(key);
  if(!t){t={ids:new Set(),carrierRank:null,turnover:null};turns.set(key,t);}
  if(v.activation&&!t.ids.has(v.activation.id)){
   const id=v.activation.id;
   t.ids.add(id);
   if(t.carrierRank===null&&v.ball.kind==='held'&&v.ball.player===id)t.carrierRank=t.ids.size;
  }
  if(v.turnover&&t.turnover===null){
   const available=v.players.filter(p=>p.side===side&&p.cell!==null&&!p.activated&&['standing','prone'].includes(p.status)).length;
   t.turnover={activations:t.ids.size,available};
  }
 }
 const result={observedTurns:turns.size,activations:0,carrierActivationSamples:0,carrierActivationRankSum:0,observedTurnovers:0,activationsBeforeTurnover:0,availableAtTurnover:0};
 for(const t of turns.values()){
  result.activations+=t.ids.size;
  if(t.carrierRank!==null){result.carrierActivationSamples++;result.carrierActivationRankSum+=t.carrierRank;}
  if(t.turnover){result.observedTurnovers++;result.activationsBeforeTurnover+=t.turnover.activations;result.availableAtTurnover+=t.turnover.available;}
 }
 return result;
}
