import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {buildReferenceDecision} from './decision.js';
import {evaluateReferenceDecision,expectedReferenceValue,outcomeValue} from './evaluation.js';
import {projectReferenceActivation,type ReferenceContinuation} from './projection.js';
import type {ReactivePolicy} from './execution.js';

export const REFERENCE_LOOKAHEAD=Object.freeze({width:4,minProbability:.05});
function continuationValue(c:ReferenceContinuation,perspective:Drive['side']){
 const view=c.view(),decision=buildReferenceDecision({...view,match:c.context()});
 if(!decision.actions.length||decision.diagnostics.coverage==='incomplete')return null;
 let best=view.side===perspective?-Infinity:Infinity;
 for(const candidate of decision.actions){
  const value=expectedReferenceValue(c.project(candidate.action),perspective).value;
  if(value===null)return null;
  best=view.side===perspective?Math.max(best,value):Math.min(best,value);
 }
 return Number.isFinite(best)?best:null;
}
export function evaluateReferenceLookahead(source:Drive,match:MatchContext,policy?:ReactivePolicy){
 const base=evaluateReferenceDecision(source,match,policy);
 if(!base.complete)return {...base,lookahead:[],selected:null};
 const perspective=source.side;
 const lookahead=base.ranked.slice(0,REFERENCE_LOOKAHEAD.width).map(entry=>{
  const projection=projectReferenceActivation(source,entry.candidate.action,match,policy,true);
  let value=0,knownMass=0,expandedMass=0,retainedMass=0,unresolvedMass=0;
  for(const branch of projection.outcomes){
   const initial=outcomeValue(branch.result,perspective);
   if(initial===null)continue;
   let next=initial;
   if(branch.result.continuation&&branch.probability>=REFERENCE_LOOKAHEAD.minProbability){
    const deeper=continuationValue(branch.result.continuation,perspective);
    if(deeper!==null){next=deeper;expandedMass+=branch.probability;}
    else{unresolvedMass+=branch.probability;retainedMass+=branch.probability;}
   }else retainedMass+=branch.probability;
   value+=branch.probability*next;knownMass+=branch.probability;
  }
  const complete=projection.complete&&Math.abs(knownMass-1)<1e-9;
  return {candidate:entry.candidate,index:entry.index,baseValue:entry.value,value:complete?value:null,expandedMass,retainedMass,unresolvedMass,knownMass,complete};
 });
 const byIndex=new Map(lookahead.map(e=>[e.index,e]));
 const ranked=base.ranked.map(e=>({...e,baseValue:e.value,value:byIndex.get(e.index)?.value??e.value})).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)||Number(a.candidate.action.kind==='end-turn')-Number(b.candidate.action.kind==='end-turn')||a.index-b.index);
 return {...base,ranked,lookahead,selected:ranked[0]?.candidate.action??null};
}
