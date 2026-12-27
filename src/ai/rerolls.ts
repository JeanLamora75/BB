import {coords} from '../index.js';
import type {Drive} from '../match/drive.js';
import type {MatchContext} from './paths.js';
export const REROLL_VERSION='reroll-v1';
// Only observable context. A team reroll can save the entire turn, not just the individual action.
export type RetryContext={check:string;roll:number;required:number;skill:boolean;team:boolean;possession:boolean;destinationScores:boolean;remaining:number;stock:number;unactivated:number;trailing:boolean;leading:boolean;actionValue:number};
export function retryPolicy(c:RetryContext):'decline'|'skill'|'team'{
 if(c.roll>=c.required)return 'decline';
 if(c.skill)return 'skill';
 if(!c.team||c.stock<=0||c.check==='interception')return 'decline';
 const chance=(7-c.required)/6;
 const ballAction=c.possession||['pickup','pass','catch'].includes(c.check);
 const value=(c.destinationScores&&c.possession?180:0)+(ballAction?65:0)+Math.min(50,Math.max(0,c.actionValue))+Math.min(40,c.unactivated*5)+15;
 const cost= c.remaining<=1?0:Math.min(55,18*c.remaining/Math.max(1,c.stock))+(c.leading?8:c.trailing?-5:0);
 return chance*value>=cost?'team':'decline';
}
export function chooseRetry(d:Drive,match?:MatchContext,actionValue=0){
 const p=d.pending;if(!p)return 'decline' as const;
 const options=d.retryOptions(),v=d.tacticalView(),unit=d.player(p.player);
 const margin=match?match.score[d.side]-match.score[d.side===0?1:0]:0;
 const context:RetryContext={check:p.check,roll:p.roll,required:p.required,skill:options.includes('skill'),team:options.includes('team'),possession:v.ball.kind==='held'&&v.ball.player===unit.id,destinationScores:coords(p.destination)[0]===v.attackX,remaining:match&&!v.bonus?Math.max(1,(match.turnsPerHalf??8)+1-match.turns[d.side]):8,stock:d.rerolls[d.side],unactivated:v.players.filter(q=>q.side===d.side&&q.cell!==null&&!q.activated&&(q.status==='standing'||q.status==='prone')).length,trailing:margin<0,leading:margin>0,actionValue};
 const decision=retryPolicy(context);
 if(p.roll<p.required){
  const reason=decision==='skill'?'skill_used':decision==='team'?'team_used':p.check==='interception'?'rule_forbidden':d.teamRetryUnavailableReason(p.player)??'insufficient_gain';
  d.recordAiRetryDecision({player:p.player,check:p.check,decision,reason,stock:context.stock,remaining:context.remaining,unactivated:context.unactivated,chance:(7-p.required)/6,possession:context.possession,bonus:v.bonus});
 }
 return decision;
}
