import type {Drive,Retry} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {combatContext,type CombatObjective} from './combat-context.js';
import {blockDistribution} from './combat-odds.js';

export type RetryInterval=Readonly<{lower:number;upper:number}>;
export type RetryAlternative=Readonly<{choice:Retry;value:RetryInterval|null;teamCost:RetryInterval|null}>;
export function retryContext(d:Drive,match?:MatchContext,objectives:readonly CombatObjective[]=[]){
 const v={...d.tacticalView(),...(match===undefined?{}:{match})},p=d.pending,b=d.blockPending;
 const context=combatContext(v,{rerolls:d.rerolls,bribes:d.bribes});
 const actor=p?v.players.find(q=>q.id===p.player):undefined;
 const options=p?d.retryOptions():b?(['decline',...(!b.retried&&v.teamRerollAvailable&&!v.landing&&d.rerolls[d.side]>0?['team']:[])] as Retry[]):[];
 const attacker=b&&v.activation?v.players.find(q=>q.id===v.activation!.id):undefined;
 const defender=b?v.players.find(q=>q.id===b.target):undefined;
 return Object.freeze({context,objectives:Object.freeze([...objectives]),kind:p?'check' as const:b?'block' as const:'none' as const,
 options:Object.freeze([...options]),check:p?.check??null,failed:p?p.roll<p.required:null,actorSide:actor?.side??attacker?.side??null,
 successOnRetry:p?(7-p.required)/6:null,block:b&&attacker&&defender?blockDistribution(b.plan,attacker.player.profile.skills,defender.player.profile.skills,attacker.side):null});
}
function valid(i:RetryInterval){return Number.isFinite(i.lower)&&Number.isFinite(i.upper)&&i.lower<=i.upper;}
// Values must share a sporting reference (the coach owning the decision).
// Costs are marginal future resource values, not probabilities or fixed thresholds.
export function compareRetries(options:readonly Retry[],alternatives:readonly RetryAlternative[]){
 if(new Set(options).size!==options.length||!options.includes('decline')||options.some(o=>!['decline','skill','team'].includes(o)))throw new Error('Invalid retry options');
 if(new Set(alternatives.map(a=>a.choice)).size!==alternatives.length||alternatives.some(a=>!options.includes(a.choice)))throw new Error('Invalid retry alternatives');
 const entries=options.map(choice=>{
  const a=alternatives.find(x=>x.choice===choice);
  if(a?.value&&!valid(a.value)||a?.teamCost&&(!valid(a.teamCost)||a.teamCost.lower<0))throw new Error('Invalid retry interval');
  const cost=choice==='team'?a?.teamCost:{lower:0,upper:0};
  const interval=a?.value&&cost?Object.freeze({lower:a.value.lower-cost.upper,upper:a.value.upper-cost.lower}):null;
  return Object.freeze({choice,interval});
 });
 const complete=entries.every(e=>e.interval!==null);
 const best=complete?entries.find(e=>entries.every(o=>o===e||e.interval!.lower>o.interval!.upper)):undefined;
 const decline=entries.find(e=>e.choice==='decline')!;
 const conserve=complete&&entries.every(e=>e===decline||decline.interval!.lower>=e.interval!.upper);
 return Object.freeze({choice:best?.choice??(conserve?'decline':null),status:best||conserve?'selected' as const:'defer' as const,entries:Object.freeze(entries),complete});
}
// Conditional binary check only; pass scatter, catches and blocks need full outcome distributions.
export function binaryRetryValue(chance:number,success:RetryInterval,failure:RetryInterval):RetryInterval{
 if(!Number.isFinite(chance)||chance<0||chance>1||!valid(success)||!valid(failure))throw new Error('Invalid binary retry');
 return Object.freeze({lower:chance*success.lower+(1-chance)*failure.lower,upper:chance*success.upper+(1-chance)*failure.upper});
}
