import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
export type RetryContextV2={failed:boolean;skill:boolean;team:boolean;stock:number;remaining:number;trailing:boolean;leading:boolean;chance:number;intention:string;ballAction:boolean;unactivated:number;check:string};
export function retryPolicyV2(c:RetryContextV2):'decline'|'skill'|'team'{
 if(!c.failed)return 'decline';
 if(c.skill)return 'skill';
 if(!c.team||c.stock<=0||c.check==='interception')return 'decline';
 const value=(c.intention==='SCORE'?120:c.intention==='RECOVER_BALL'?85:c.intention==='ATTACK_CARRIER'?65:(c.intention==='ADVANCE_BALL'||c.intention==='OPEN_BREACH')?55:15)+(c.ballAction?30:0)+Math.min(30,c.unactivated*4);
 const cost=c.remaining<=1?0:Math.min(65,20*c.remaining/c.stock)+(c.leading?8:c.trailing?-8:0);
 return c.chance>0&&c.chance*value>=cost?'team':'decline';
}
export function chooseRetryV2(d:Drive,intention:string,match?:MatchContext){
 const p=d.pending;if(!p)return 'decline' as const;
 const options=d.retryOptions();
 if(p.roll>=p.required)return 'decline' as const;
 if(options.includes('skill'))return 'skill' as const;
 if(!options.includes('team'))return 'decline' as const;
 const v=d.tacticalView(),margin=match?match.score[d.side]-match.score[d.side===0?1:0]:0;
 const c:RetryContextV2={failed:true,skill:false,team:true,stock:d.rerolls[d.side],remaining:match?Math.max(1,(match.turnsPerHalf??8)+1-match.turns[d.side]):8,trailing:margin<0,leading:margin>0,chance:(7-p.required)/6,intention,ballAction:v.ball.kind==='held'&&v.ball.player===p.player||['pickup','pass','catch'].includes(p.check),unactivated:v.players.filter(q=>q.side===d.side&&q.cell!==null&&!q.activated&&(q.status==='standing'||q.status==='prone')).length,check:p.check};
 const decision=retryPolicyV2(c);
 d.recordAiRetryDecision({player:p.player,check:p.check,decision,reason:decision==='team'?'team_used':p.check==='interception'?'rule_forbidden':'insufficient_gain',stock:c.stock,remaining:c.remaining,unactivated:c.unactivated,chance:c.chance,possession:v.ball.kind==='held'&&v.ball.player===p.player,bonus:v.bonus});
 return decision;
}
