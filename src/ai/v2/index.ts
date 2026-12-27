import type { Drive } from '../../match/drive.js';
import { SearchBudget, type MatchContext } from '../paths.js';
import { chooseOffense, type OffensiveDecision } from './offense.js';
import { chooseDefense, type DefensiveDecision } from './defense.js';
import { analyzeContext } from './context.js';
import { executeDefensiveBlock, executeOffensiveMove, executeTransfer, type ExecutionResult } from './executor.js';

export type OffensiveTrace = Readonly<{
  decision: OffensiveDecision | DefensiveDecision;
  budgetBefore: number;
  budgetAfter: number;
  execution: ExecutionResult | null;
}>;
export type OffensiveTurnResult = Readonly<{
  ended: boolean;
  reason: 'score' | 'turnover' | 'phase-change' | 'blocked' | 'unsupported-context' |
    'budget-exhausted' | 'no-useful-action' | 'invalidated' | 'safety-limit' | 'bonus-deferred' | 'exception';
  error?:string;
  used: number;
  decisions: readonly OffensiveTrace[];
}>;

// Experimental offensive controller; not the default match controller.
export function playTurnV2(d: Drive, budget: SearchBudget, match?: MatchContext): OffensiveTurnResult {
  const side=d.side, bonus=d.bonusActive, start=budget.used;
  const decisions: OffensiveTrace[]=[];
  let prepared=false;
  const result=(ended:boolean,reason:OffensiveTurnResult['reason']):OffensiveTurnResult =>
    ({ended,reason,used:budget.used-start,decisions});
  try {
  for(let i=0;i<32;i++){
    if(d.scorer!==null) return result(true,'score');
    if(d.closed || d.side!==side || d.bonusActive!==bonus) return result(true,'phase-change');
    const view=d.tacticalView();
    if(view.blocked || view.activation) return result(false,'blocked');
    if(d.turnover){d.endTurn();return result(true,'turnover');}
    // Conservative temporary bonus policy: decline optional activations.
    if(view.bonus){d.endTurn();return result(true,'bonus-deferred');}
    const budgetBefore=budget.remaining;
    const context=match?{...view,match}:view;
    const decision=analyzeContext(context).possession==='enemy'?chooseDefense(context,budget,!prepared):chooseOffense(context,budget,!prepared);
    const budgetAfter=budget.remaining;
    if(decision.kind==='end'){
      decisions.push({decision,budgetBefore,budgetAfter,execution:null});
      if(decision.reason==='blocked'||decision.reason==='unsupported-context') return result(false,decision.reason);
      d.endTurn();return result(true,decision.reason);
    }
    decisions.push({decision,budgetBefore,budgetAfter,execution:null});
    if(decision.kind==='move'&&(decision.intention==='PROTECT_BALL'||decision.intention==='SUPPORT_BLOCK'))prepared=true;
    const execution=decision.kind==='block'?executeDefensiveBlock(d,decision,match):decision.kind==='pass'||decision.kind==='handoff'?executeTransfer(d,decision,match):executeOffensiveMove(d,decision,match);
    decisions[decisions.length-1]={decision,budgetBefore,budgetAfter,execution};
    if(execution.reason==='score'||execution.reason==='phase-change') return result(true,execution.reason);
    if(execution.reason==='blocked') return result(false,'blocked');
    if(execution.reason==='turnover'){
      if(d.tacticalView().blocked || d.activation) return result(false,'blocked');
      d.endTurn();return result(true,'turnover');
    }
    // Replan only when an activation was actually consumed and the engine is ready.
    const after=d.tacticalView();
    if(after.blocked||after.activation)return result(false,'blocked');
    const actorId='path' in decision?decision.path.player:decision.player;
    const consumed=view.players.some(p=>p.id===actorId&&!p.activated)&&after.players.some(p=>p.id===actorId&&p.activated);
    if(execution.reason==='invalidated'&&!consumed){
      // No progress: retain diagnostic failure instead of retrying the same plan.
      return result(false,'invalidated');
    }
    if(!consumed)return result(false,'invalidated');
  }
  return result(false,'safety-limit');
  }catch(e){return {...result(false,'exception'),error:e instanceof Error?e.message:String(e)};}
}

// Compatibility with the initial experimental entry point.
export const playOffensiveTurn=playTurnV2;
