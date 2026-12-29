import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {evaluateReferenceLookahead} from './lookahead.js';
import {executeReferenceActivation} from './execution.js';
import {referencePolicyForMatch} from './reactive.js';
import {localPhase} from './local-actions.js';

export function playReferenceDecision(d:Drive,match:MatchContext){
 const phase=localPhase(d.tacticalView());
 if(phase==='turnover'){
  const action={kind:'end-turn',reason:'turnover'} as const;
  return {status:'executed' as const,action,execution:executeReferenceActivation(d,action,referencePolicyForMatch(match)),decision:null};
 }
 if(phase!=='normal')return {status:'unsupported-phase' as const,phase,action:null,execution:null,decision:null};
 const decision=evaluateReferenceLookahead(d,match);
 const action=decision.selected;
 if(!decision.complete||!action)return {status:'incomplete-decision' as const,action:null,execution:null,decision};
 const execution=executeReferenceActivation(d,action,referencePolicyForMatch(match));
 return {status:execution.reason==='invalidated'||execution.reason==='blocked'?'execution-error' as const:'executed' as const,action,execution,decision};
}
