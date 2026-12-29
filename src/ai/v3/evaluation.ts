import {coords} from '../../index.js';
import type {Drive} from '../../match/drive.js';
import type {MatchContext,TacticalView} from '../paths.js';
import {squareThreat,distance} from './context.js';
import {buildReferenceDecision} from './decision.js';
import {projectReferenceActivation} from './projection.js';
import type {ReactivePolicy} from './execution.js';

type Outcome=ReturnType<typeof projectReferenceActivation>['outcomes'][number]['result'];
// Provisional transparent surrogate for LUGL's learned future touchdown margin.
// Coefficients are new, uncalibrated reference adaptations, not V2 weights.
export function referenceStateValue(v:TacticalView,perspective:TacticalView['side'],terminal=false,closed=false):number|null{
 const match=v.match;if(!match||match.turnsPerHalf===undefined)return null;
 const opponent=perspective===0?1:0;
 const margin=match.score[perspective]-match.score[opponent];
 if(terminal)return margin;
 const remaining=(side:TacticalView['side'])=>Math.max(0,match.turnsPerHalf!-match.turns[side])+Number(v.side===side);
 const units=(side:TacticalView['side'])=>v.players.filter(p=>p.side===side&&p.cell!==null);
 const strength=(side:TacticalView['side'])=>units(side).reduce((sum,p)=>sum+(p.status==='standing'?1:p.status==='prone' ? .65 : p.status==='stunned' ? .25 : 0),0);
 const material=.025*(strength(perspective)-strength(opponent));
 if(closed||v.closed||v.scorer!==null)return margin+material;
 const goal=(side:TacticalView['side'])=>side===v.side?v.attackX:25-v.attackX;
 const sign=(side:TacticalView['side'])=>side===perspective?1:-1;
 if(v.ball.kind==='held'){
  const holder=v.players.find(p=>p.id===(v.ball as {player:number}).player);
  if(!holder||holder.cell===null)return null;
  const progress=1-Math.abs(coords(holder.cell)[0]-goal(holder.side))/25;
  const safety={contact:.35,normal:.65,'one-gfi':.78,extended:.88,outside:1}[squareThreat(v,holder.cell,holder.side)];
  const time=Math.min(1,remaining(holder.side)*Math.max(1,holder.player.profile.ma)/Math.max(1,Math.abs(coords(holder.cell)[0]-goal(holder.side))));
  return margin+material+sign(holder.side)*(.25+.65*progress)*safety*time;
 }
 if(v.ball.kind==='loose'){
  const at=v.ball.cell;
  const access=(side:TacticalView['side'])=>Math.max(0,...units(side).filter(p=>p.status==='standing'||p.status==='prone').map(p=>1/(1+distance(p.cell!,at)+(p.status==='prone'?3:0))));
  return margin+material+.25*(access(perspective)-access(opponent));
 }
 return null;
}
export function outcomeValue(o:Outcome,perspective:TacticalView['side']){
 if(!o.settled)return null;
 return referenceStateValue(o.view,perspective,o.matchTerminal,o.view.closed||o.phase!=='turn');
}
export function expectedReferenceValue(projection:ReturnType<typeof projectReferenceActivation>,perspective:TacticalView['side']){
 let value=0,knownMass=0;
 for(const branch of projection.outcomes){
  const score=outcomeValue(branch.result,perspective);
  if(score===null)continue;
  value+=branch.probability*score;knownMass+=branch.probability;
 }
 const complete=projection.complete&&Math.abs(knownMass-1)<1e-9;
 return {value:complete?value:null,knownMass,partialValue:value,complete};
}
export function streamReferenceValue(source:Drive,action:Parameters<typeof projectReferenceActivation>[1],match:MatchContext,policy?:ReactivePolicy){
 let value=0,knownMass=0;
 const projection=projectReferenceActivation(source,action,match,policy,false,(outcome,probability)=>{
  const score=outcomeValue(outcome,source.side);
  if(score!==null){value+=probability*score;knownMass+=probability;}
 });
 const complete=projection.complete&&Math.abs(knownMass-1)<1e-9;
 return {value:complete?value:null,knownMass,partialValue:value,complete,replays:projection.replays};
}
export function evaluateReferenceDecision(source:Drive,match:MatchContext,policy?:ReactivePolicy){
 const decision=buildReferenceDecision({...source.tacticalView(),match});
 const ranked=decision.actions.map((candidate,index)=>{
  return {candidate,index,...streamReferenceValue(source,candidate.action,match,policy)};
 }).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)||a.index-b.index);
 // An unknown candidate is not evidence that EndTurn or any other action is best.
 const complete=ranked.length>0&&ranked.every(a=>a.complete);
 return {decision,ranked,complete,selected:complete?ranked[0]!.candidate.action:null};
}
