import {coords} from '../index.js';
import type {Drive} from '../match/drive.js';
import {AI_CONFIG,SearchBudget,type TacticalView} from './paths.js';
import {candidates,chooseA,playTurn,type Decision,type TurnResult} from './policy-a.js';
export type Level=keyof typeof AI_CONFIG;
export type SearchReport={decision:Decision;sequence:readonly Decision[];value:number;expanded:number;depthReached:number;projections:number};
type Node={view:TacticalView;sequence:Decision[];value:number;probability:number;terminal:boolean};
// Project only successful movement outcomes. Blocks remain terminal branches:
// we do not invent their uncertain displacement, injury or ball consequences.
export function projectMove(v:TacticalView,d:Extract<Decision,{kind:'move'}>):TacticalView{
 const p=d.path;
 const players=v.players.map(q=>q.id===p.player?{...q,cell:p.destination,status:'standing' as const,activated:true,spent:p.spent,leapUsed:q.leapUsed||p.steps.some(s=>s.kind==='leap')}:q);
 const ball=p.hasBall?{kind:'held' as const,player:p.player}:v.ball;
 return {...v,players,ball,activation:null};
}
function terminal(v:TacticalView,d:Decision){return d.kind!=='move'||d.path.hasBall&&coords(d.path.destination)[0]===v.attackX;}
function localCandidates(v:TacticalView,budget:SearchBudget,quota:number){
 const local=new SearchBudget(Math.min(budget.remaining,quota));
 const result=candidates(v,local);
 for(let i=0;i<local.used;i++)budget.take();
 return result;
}
// A bounded beam over successive activations, not a simulation of future dice.
// Rewards of later decisions are discounted by the probability of reaching them.
export function search(level:Level,v:TacticalView,budget:SearchBudget):SearchReport{
 const config=AI_CONFIG[level],before=budget.used;
 if(budget.limit>config.budget)throw new Error('Budget IA dépassé');
 const stop:Decision={kind:'end',value:0};
 if(level==='A'){const decision=chooseA(v,budget);return {decision,sequence:[decision],value:decision.value,expanded:budget.used-before,depthReached:decision.kind==='end'?0:1,projections:0};}
 let beam:Node[]=[{view:v,sequence:[],value:0,probability:1,terminal:false}],best:Node={...beam[0]!,sequence:[stop],terminal:true};
 let depthReached=0,projections=0;
 for(let depth=0;depth<config.depth&&budget.remaining;depth++){
  const next:Node[]=[];
  const quota=Math.max(1,Math.floor(budget.remaining/((config.depth-depth)*Math.max(1,beam.length))));
  for(const n of beam){
   if(n.terminal)continue;
   const choices=localCandidates(n.view,budget,quota).slice(0,config.width);
   for(const decision of choices){
    if(decision.kind==='end')continue;
    if(!budget.take())break;
    const done=terminal(n.view,decision);
    const projected=decision.kind==='move'&&!done?projectMove(n.view,decision):n.view;
    if(projected!==n.view)projections++;
    const child:Node={view:projected,sequence:[...n.sequence,decision],value:n.value+n.probability*decision.value,probability:n.probability*(decision.kind==='move'?decision.path.success:1),terminal:done};
    depthReached=Math.max(depthReached,child.sequence.length);
    if(child.value>best.value)best=child;
    if(!done)next.push(child);
   }
  }
  beam=next.sort((a,b)=>b.value-a.value).slice(0,config.width);
  if(!beam.length)break;
 }
 return {decision:best.sequence[0]!,sequence:best.sequence,value:best.value,expanded:budget.used-before,depthReached,projections};
}
export function playTurnLevel(d:Drive,level:Level,budget=new SearchBudget(AI_CONFIG[level].budget)):TurnResult{
 return playTurn(d,budget,AI_CONFIG[level].budget,(v,b)=>search(level,v,b).decision);
}
