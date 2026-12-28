import {neighbors} from '../../index.js';
import {eligible, type TacticalView, type SearchBudget} from '../paths.js';
import {carrierBlockOdds,type DefensiveDecision} from './defense.js';

// Cheap, bounded contact search. No projected dice or team rerolls.
export function chooseAttritionBlock(view:TacticalView,budget:SearchBudget):Extract<DefensiveDecision,{kind:'block'}>|undefined{
 if(view.blocked||view.turnover||view.activation||view.bonus)return undefined;
 const ball=view.ball;
 const actors=view.players.filter(p=>eligible(view,p)&&p.status==='standing'&&!(ball.kind==='held'&&ball.player===p.id)).sort((a,b)=>a.id-b.id);
 const opponents=view.players.filter(p=>p.side!==view.side&&p.status==='standing'&&p.cell!==null).sort((a,b)=>a.id-b.id);
 let best:Extract<DefensiveDecision,{kind:'block'}>|undefined;
 for(const p of actors){
  for(const q of opponents){
   if(!neighbors(p.cell!).includes(q.cell!))continue;
   if(!budget.take())return best;
   const odds=carrierBlockOdds(view,p,q);
   if(odds.turnover>1/9+1e-9||odds.success<0.5)continue;
   if(!best||odds.turnover<best.turnover||odds.turnover===best.turnover&&odds.success>best.success)
    best={kind:'block',intention:'ATTRITION_BLOCK',player:p.id,target:q.id,...odds};
  }
 }
 return best;
}
