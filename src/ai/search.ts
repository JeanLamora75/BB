import {coords} from '../index.js';
import type {Drive} from '../match/drive.js';
import {AI_CONFIG,SearchBudget,eligible,findPaths,type TacticalView,type MatchContext} from './paths.js';
import {candidates,playTurn,immediateScoringCarrier,type Decision,type TurnResult,type CoordinationDiagnostic} from './policy-a.js';
import {evaluatePath} from './evaluation.js';
export type Level=keyof typeof AI_CONFIG;
export type ScoringDiagnostic={inRange:boolean;found:boolean;selected:boolean;bestSuccess:number|null};
export type RecoveryDiagnostic={candidates:number;bestForward:number;selected:boolean;selectedNet:number|null;selectedSuccess:number|null};
export type CarrierAudit={player:number;generated:number;referenceExpanded:number;referenceExhausted:boolean;generatedForward:number;referenceForward:number;generatedBest:number|null;referenceBest:number|null;referenceExample:ReturnType<typeof evaluatePath>|null;referenceSuccess:number|null;referenceDistance:number|null};
export type CandidateDiagnostic={quota:number;counts:Record<string,number>;positive:Record<string,number>;best:Record<string,number>};
export type SearchReport={coordination?:CoordinationDiagnostic;candidateDiagnostic?:CandidateDiagnostic;carrierAudit?:CarrierAudit;recovery?:RecoveryDiagnostic;scoring?:ScoringDiagnostic;passCandidates?:number;decision:Decision;sequence:readonly Decision[];value:number;expanded:number;depthReached:number;projections:number};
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
function localCandidates(v:TacticalView,budget:SearchBudget,quota:number,coordination?:CoordinationDiagnostic){
 const local=new SearchBudget(Math.min(budget.remaining,quota));
 const result=candidates(v,local,coordination);
 for(let i=0;i<local.used;i++)budget.take();
 return result;
}
// A bounded beam over successive activations, not a simulation of future dice.
// Rewards of later decisions are discounted by the probability of reaching them.
export function search(level:Level,v:TacticalView,budget:SearchBudget,auditCarrier=false):SearchReport{
 const config=AI_CONFIG[level],before=budget.used;
 if(budget.limit>config.budget)throw new Error('Budget IA dépassé');
 const stop:Decision={kind:'end',value:0};
 if(level==='A'){
 // R05.4 experiment: retain a bounded reserve for later activations.
 const carrier=immediateScoringCarrier(v);
 const remainingPlayers=v.players.filter(p=>eligible(v,p)).length;
 const divisor=Math.max(1,Math.min(4,remainingPlayers));
 const ordinary=Math.ceil(budget.remaining/divisor);
 const quota=carrier!==null?Math.max(ordinary,Math.ceil(budget.remaining/2)):ordinary;
 const coordination:CoordinationDiagnostic|undefined=auditCarrier?{attempted:false,reason:'ordinary-policy',routes:0,supports:0,checked:0,rejected:{},selected:false}:undefined;
 const choices=localCandidates(v,budget,quota,coordination),decision=choices[0]!;
 const scores=choices.filter((d):d is Extract<Decision,{kind:'move'}>=>d.kind==='move'&&d.path.player===carrier&&d.path.hasBall&&coords(d.path.destination)[0]===v.attackX);
 const scoring:ScoringDiagnostic={inRange:carrier!==null,found:scores.length>0,selected:scores.includes(decision as Extract<Decision,{kind:'move'}>),bestSuccess:scores.length?Math.max(...scores.map(d=>d.path.success)):null};
 const loose=v.ball.kind==='loose'&&!v.bonus?v.ball.cell:null;
 const recoveries=loose===null?[]:choices.filter((d):d is Extract<Decision,{kind:'move'}>=>d.kind==='move'&&d.path.hasBall);
 const net=(d:Extract<Decision,{kind:'move'}>)=>Math.abs(coords(loose!)[0]-v.attackX)-Math.abs(coords(d.path.destination)[0]-v.attackX);
 const picked=decision.kind==='move'&&recoveries.includes(decision)?decision:null;
 const recovery:RecoveryDiagnostic|undefined=loose===null?undefined:{candidates:recoveries.length,bestForward:Math.max(0,...recoveries.map(net)),selected:picked!==null,selectedNet:picked?net(picked):null,selectedSuccess:picked?picked.path.success:null};
 const counts:Record<string,number>={},positive:Record<string,number>={},best:Record<string,number>={};
 for(const c of choices){counts[c.kind]=(counts[c.kind]??0)+1;if(c.value>0)positive[c.kind]=(positive[c.kind]??0)+1;best[c.kind]=Math.max(best[c.kind]??-Infinity,c.value);}
 let carrierAudit:CarrierAudit|undefined;
 if(auditCarrier&&decision.kind==='end'&&v.ball.kind==='held'){
  const id=v.ball.player,p=v.players.find(q=>q.id===id);
  if(p&&eligible(v,p)&&p.cell!==null){
   const originDistance=Math.abs(coords(p.cell)[0]-v.attackX);
   const forward=(at:number)=>originDistance-Math.abs(coords(at)[0]-v.attackX);
   const generated=choices.filter((c):c is Extract<Decision,{kind:'move'}>=>c.kind==='move'&&c.path.player===id&&c.path.hasBall);
   const reference=findPaths(v,id,new SearchBudget(256));
   const advancing=reference.paths.filter(p=>p.hasBall&&forward(p.destination)>0).map(path=>({path,evaluation:evaluatePath(v,path)})).sort((a,b)=>b.evaluation.total-a.evaluation.total);
   const bestRef=advancing[0];
   carrierAudit={player:id,generated:generated.length,referenceExpanded:reference.expanded,referenceExhausted:reference.exhausted,generatedForward:generated.filter(c=>forward(c.path.destination)>0).length,referenceForward:advancing.length,generatedBest:generated.length?Math.max(...generated.map(c=>c.value)):null,referenceBest:bestRef?.evaluation.total??null,referenceExample:bestRef?.evaluation??null,referenceSuccess:bestRef?.path.success??null,referenceDistance:bestRef?forward(bestRef.path.destination):null};
  }
 }
 return {...(coordination?{coordination}:{}),...(carrierAudit?{carrierAudit}:{}),candidateDiagnostic:{quota,counts,positive,best},...(recovery===undefined?{}:{recovery}),scoring,passCandidates:choices.filter(d=>d.kind==='pass'||d.kind==='move-pass').length,decision,sequence:[decision],value:decision.value,expanded:budget.used-before,depthReached:decision.kind==='end'?0:1,projections:0};}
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

/** Diagnostic séparé du journal réglementaire. Les séquences sont hypothétiques,
 * sauf leur première décision, effectivement sélectionnée par le contrôleur. */
export type DecisionDiagnostic={
 readonly coordination?:CoordinationDiagnostic;
 readonly carrierAudit?:CarrierAudit;readonly candidateDiagnostic?:CandidateDiagnostic;readonly primarySelected?:Decision['kind'];readonly carrierDistance?:number|null;readonly possession?:'own'|'enemy'|'loose'|'other';readonly eligiblePlayers?:number;
 readonly selected:Decision['kind'];readonly player:number|null;readonly target:number|null;
 readonly destination:number|null;readonly value:number;readonly ballBefore?:TacticalView['ball'];readonly origin?:number|null;readonly hypotheticalSequence:readonly Decision['kind'][];
 readonly expanded:number;readonly depthReached:number;readonly projections:number;
 readonly remainingBefore:number;readonly remainingAfter:number;
 readonly budgetStop:boolean;
 readonly recovery?:RecoveryDiagnostic;
 readonly scoring?:ScoringDiagnostic;
 readonly passCandidates?:number;
 readonly fallback?:{readonly selected:Decision['kind'];readonly player:number|null;readonly destination:number|null;readonly value:number;readonly expanded:number;readonly examined:readonly number[]};
};
export type TurnDiagnostic={
 readonly level:Level;readonly side:ReturnType<Drive['tacticalView']>['side'];readonly bonus:boolean;
 readonly budgetLimit:number;readonly budgetBefore:number;readonly budgetAfter:number;
 readonly expanded:number;readonly depthReached:number;readonly projections:number;
 readonly decisions:readonly DecisionDiagnostic[];readonly actions:number|null;
 readonly ended:boolean;readonly reason:TurnResult['reason']|'exception';
 readonly fallbackExpanded:number;readonly fallbackDecisions:number;readonly fallbackExamined:readonly number[];
 readonly error:string|null;readonly budgetExhausted:boolean;readonly budgetStops:number;
};
/** Preserve the executor and decision policy; observe only their existing outputs. */
export function diagnoseTurn(d:Drive,level:Level,budget=new SearchBudget(AI_CONFIG[level].budget),match?:MatchContext):TurnDiagnostic{
 const side=d.side,bonus=d.bonusActive,budgetBefore=budget.used;
 const decisions:DecisionDiagnostic[]=[];let currentView:TacticalView|undefined;
 let result:TurnResult|null=null,error:string|null=null,fallbackExpanded=0,fallbackDecisions=0;
 const fallbackExamined=new Set<number>();
 try{
  result=playTurn(d,budget,AI_CONFIG[level].budget,(v,b)=>{
   currentView=v;
   const remainingBefore=b.remaining,report=search(level,match?{...v,match}:v,b,Boolean(match?.tactic)),decision=report.decision;
   const held=v.ball.kind==='held'?v.players.find(p=>p.id===(v.ball as {player:number}).player):undefined;
   decisions.push({...(report.coordination?{coordination:report.coordination}:{}),...(report.carrierAudit?{carrierAudit:report.carrierAudit}:{}),primarySelected:decision.kind,carrierDistance:held?.side===v.side&&held.cell!==null?Math.abs(coords(held.cell)[0]-v.attackX):null, possession:held?held.side===v.side?'own':'enemy':v.ball.kind==='loose'?'loose':'other',eligiblePlayers:v.players.filter(p=>eligible(v,p)).length,...(report.candidateDiagnostic?{candidateDiagnostic:report.candidateDiagnostic}:{}),selected:decision.kind,
    player:decision.kind==='end'?null:'path' in decision?decision.path.player:decision.player,
    target:'target' in decision?decision.target:null,
    destination:'path' in decision?decision.path.destination:null,
    ballBefore:v.ball,origin:decision.kind==='end'?null:v.players.find(p=>p.id===('path' in decision?decision.path.player:decision.player))?.cell??null,
    value:report.value,hypotheticalSequence:report.sequence.map(x=>x.kind),
    expanded:report.expanded,depthReached:report.depthReached,projections:report.projections,
    remainingBefore,remainingAfter:b.remaining,budgetStop:false,...(report.recovery===undefined?{}:{recovery:report.recovery}),...(report.scoring===undefined?{}:{scoring:report.scoring}),...(report.passCandidates===undefined?{}:{passCandidates:report.passCandidates})});
   return decision;
  },report=>{
   fallbackExpanded+=report.expanded;fallbackDecisions++;for(const id of report.examined)fallbackExamined.add(id);
   const d=report.decision,last=decisions[decisions.length-1]!;
   decisions[decisions.length-1]={...last,selected:d.kind,player:d.kind==='end'?null:'path' in d?d.path.player:d.player,target:'target' in d?d.target:null,destination:'path' in d?d.path.destination:null,origin:d.kind==='end'?null:currentView?.players.find(p=>p.id===('path' in d?d.path.player:d.player))?.cell??null,value:d.value,fallback:{selected:d.kind,player:d.kind==='end'?null:'path' in d?d.path.player:d.player,destination:'path' in d?d.path.destination:null,value:d.value,expanded:report.expanded,examined:report.examined}};
  },match);
 }catch(e){error=e instanceof Error?e.message:String(e);}
 return {level,side,bonus,budgetLimit:budget.limit,budgetBefore,budgetAfter:budget.used,
  expanded:budget.used-budgetBefore,depthReached:Math.max(0,...decisions.map(x=>x.depthReached)),
  projections:decisions.reduce((n,x)=>n+x.projections,0),decisions,
  actions:result?.actions??null,ended:result?.ended??false,reason:result?.reason??'exception',
  fallbackExpanded,fallbackDecisions,fallbackExamined:[...fallbackExamined].sort((a,b)=>a-b),error,budgetExhausted:budget.remaining===0,budgetStops:decisions.filter(x=>x.budgetStop).length};
}
