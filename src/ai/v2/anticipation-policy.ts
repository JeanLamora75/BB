import type {EvaluatedNode,EvaluatedChance,ValueInterval} from './anticipation-evaluation.js';
import type {MacroAction} from './macro-actions.js';

export type PolicyChoice=Readonly<{action:MacroAction|null;reason:'dominance'|'midpoint-fallback'|'end-turn-fallback'|'defer';certifiedWithinModel:boolean;interval:ValueInterval|null;advantageOverEnd:ValueInterval|null}>;
const EPS=1e-9;
const midpoint=(i:ValueInterval)=>(i.lower+i.upper)/2;
export function chooseAnticipationPolicy(node:EvaluatedNode,bounds:ValueInterval):PolicyChoice{
 const choices=node.alternatives;
 const ends=choices.filter(a=>a.action.kind==='end-turn');
 const end=ends.length===1?ends[0]:undefined;
 const result=(a:EvaluatedChance|undefined,reason:PolicyChoice['reason'],certifiedWithinModel=false):PolicyChoice=>Object.freeze({
  action:a?.action??null,reason,certifiedWithinModel,interval:a?.interval??null,
  advantageOverEnd:a&&end?Object.freeze(a===end?{lower:0,upper:0}:{lower:a.interval.lower-end.interval.upper,upper:a.interval.upper-end.interval.lower}):null
 });
 if(!choices.length||!end)return result(undefined,'defer');
 const dominant=choices.find(a=>choices.every(b=>a===b||a.interval.lower>b.interval.upper+EPS)&&
  (node.reason!=='partial-decision'||a.interval.lower>=bounds.upper-EPS));
 if(dominant&&choices.length>1)return result(dominant,'dominance',true);
 // Midpoint is a provisional decision convention, NOT an expected value.
 // Do not choose an entirely unknown active action or one dominated by stopping.
 const candidates=choices.filter(a=>a!==end&&!choices.some(b=>a!==b&&b.interval.lower>a.interval.upper+EPS)&&
  (a.interval.lower>bounds.lower+EPS||a.interval.upper<bounds.upper-EPS)&&
  a.interval.upper>end.interval.lower+EPS&&midpoint(a.interval)>midpoint(end.interval)+EPS);
 candidates.sort((a,b)=>midpoint(b.interval)-midpoint(a.interval)||b.interval.lower-a.interval.lower);
 if(candidates.length)return result(candidates[0],'midpoint-fallback');
 // An entirely unknown stopping value is not a reason to end the real turn.
 if(node.reason==='partial-decision'||choices.length===1||end.interval.lower<=bounds.lower+EPS&&end.interval.upper>=bounds.upper-EPS)return result(undefined,'defer');
 return result(end,'end-turn-fallback');
}
export function compareAnticipationStrategies(node:EvaluatedNode,bounds:ValueInterval){
 const choice=chooseAnticipationPolicy(node,bounds);
 const alternatives=node.alternatives.map(a=>Object.freeze({action:a.action,interval:a.interval,midpoint:midpoint(a.interval),width:a.interval.upper-a.interval.lower,dominated:node.alternatives.some(b=>a!==b&&b.interval.lower>a.interval.upper+EPS)}));
 return Object.freeze({choice,alternatives:Object.freeze(alternatives),calibrated:false,scope:'generated-actions-only' as const});
}
