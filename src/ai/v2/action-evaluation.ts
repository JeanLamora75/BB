import type {MacroAction} from './macro-actions.js';
import type {evaluateSportingState} from './sporting-evaluation.js';
type StateValue=Pick<ReturnType<typeof evaluateSportingState>,'reference'|'value'|'teams'>;
export type SportingOutcome=Readonly<{probability:number;evaluation:StateValue|null}>;
export type ActionConsequences=Readonly<{action:MacroAction;outcomes:readonly SportingOutcome[]}>;
const EPS=1e-9;
export function evaluateConsequences(baseline:StateValue,input:ActionConsequences){
 let supplied=0,valued=0,weighted=0,worst:number|null=null,best:number|null=null;
 for(const o of input.outcomes){
  if(!Number.isFinite(o.probability)||o.probability<0||o.probability>1)throw new RangeError('Invalid outcome probability');
  supplied+=o.probability;
  if(o.evaluation&&o.evaluation.reference!==baseline.reference)throw new Error('Mixed sporting reference');
  const v=o.evaluation?.value;
  if(v===null||v===undefined||o.probability===0)continue;
  if(!Number.isFinite(v))throw new RangeError('Invalid sporting value');
  valued+=o.probability;weighted+=o.probability*v;
  worst=worst===null?v:Math.min(worst,v);best=best===null?v:Math.max(best,v);
 }
 if(supplied>1+EPS)throw new RangeError('Outcome probability mass exceeds one');
 const complete=Math.abs(1-valued)<=EPS;
 const expected=complete?weighted/valued:null;
 const delta=expected!==null&&baseline.value!==null?expected-baseline.value:null;
 return Object.freeze({action:input.action,reference:baseline.reference,expected,delta,complete,
  suppliedMass:Math.min(1,supplied),valuedMass:Math.min(1,valued),omittedMass:Math.max(0,1-supplied),
  unvaluedMass:Math.max(0,supplied-valued),weightedKnownContribution:weighted,
  conditionalKnownMean:valued>0?weighted/valued:null,worstKnown:worst,bestKnown:best});
}
export function compareConsequences(baseline:StateValue,inputs:readonly ActionConsequences[]){
 const evaluations=inputs.map(i=>evaluateConsequences(baseline,i));
 const ranked=evaluations.filter(e=>e.expected!==null).sort((a,b)=>b.expected!-a.expected!);
 const endTurns=evaluations.filter(e=>e.action.kind==='end-turn');
 const endTurn=endTurns.length===1?endTurns[0]:null;
 const comparisons=evaluations.map(e=>Object.freeze({evaluation:e,advantageOverEndTurn:e.expected!==null&&endTurn?.expected!==null&&endTurn?.expected!==undefined?e.expected-endTurn.expected:null}));
 const complete=evaluations.length>0&&evaluations.every(e=>e.complete)&&endTurns.length===1;
 return Object.freeze({evaluations:Object.freeze(evaluations),rankedComplete:Object.freeze(ranked),endTurn,comparisons:Object.freeze(comparisons),complete,
  best:complete?ranked[0]??null:null,unranked:evaluations.length-ranked.length});
}
