import type {ComputationBudget} from './computation-budget.js';
import {CELLS,coords,neighbors,SKILLS} from '../../index.js';
import {eligible,occupancy,type Path,type TacticalView} from '../paths.js';
import type {buildDestinationPool} from './destination-pool.js';

export type DestinationEntry=ReturnType<typeof buildDestinationPool>['entries'][number];
export type CollectiveResource='blitz'|'pass'|'handoff'|'foul';
export type MacroMovement=Readonly<{player:number;path:Path;movementCost:number;movementSuccess:number;destination:DestinationEntry|null;searchTruncated:boolean}>;
export type MoveMacro=MacroMovement&Readonly<{kind:'move';terminalCost:0;resource:null;outcomes:readonly ('stand'|'recover'|'touchdown')[]}>;
export type TerminalMacro=MacroMovement&Readonly<({kind:'block';resource:null;terminalCost:0}|{kind:'blitz';resource:'blitz';terminalCost:1}|{kind:'pass';resource:'pass';terminalCost:0}|{kind:'handoff';resource:'handoff';terminalCost:0}|{kind:'foul';resource:'foul';terminalCost:0})&{target:number}>;
export type EndTurnMacro=Readonly<{kind:'end-turn';reason:'choice'|'turnover'}>;
export type MacroAction=MoveMacro|TerminalMacro|EndTurnMacro;
export type MacroContext='normal'|'turnover'|'blocked'|'activation-open'|'special-phase';
export function macroContext(view:TacticalView):MacroContext{
 if(view.blocked||view.closed||view.landing||view.scorer!==null)return 'blocked';
 if(view.activation)return 'activation-open';
 if(view.bonus)return 'special-phase';
 return view.turnover?'turnover':'normal';
}

// Structural replay of a conditional path on a fixed board. No dice,
// no mutation, no certification of probability or future execution.
export function validMacroPath(view:TacticalView,path:Path,allowEmpty=false):boolean{
 if(macroContext(view)!=='normal')return false;
 const actor=view.players.find(p=>p.id===path.player);
 if(!actor||!eligible(view,actor)||actor.cell===null||(!allowEmpty&&!path.steps.length)||!Number.isFinite(path.success)||path.success<=0||path.success>1)return false;
 const profile=actor.player.profile,limit=profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2);
 let at=actor.cell,standing=actor.status==='standing',spent=0,leaped=false;
 let held=view.ball.kind==='held'&&view.ball.player===actor.id;
 for(const step of path.steps){
  if(held&&coords(at)[0]===view.attackX)return false;
  if(step.kind==='stand'){
   if(standing||spent!==0||profile.ma<3)return false;
   standing=true;spent=3;continue;
  }
  if(!standing||!Number.isInteger(step.to)||step.to<0||step.to>=CELLS||occupancy(view,step.to,actor.id))return false;
  if(step.kind==='step'){if(!neighbors(at).includes(step.to))return false;spent++;}
  else{
   const [x,y]=coords(at),[u,v]=coords(step.to),distance=Math.max(Math.abs(x-u),Math.abs(y-v));
   if(leaped||!profile.skills.includes(SKILLS.Leap)||distance<1||distance>2)return false;
   leaped=true;spent+=2;
  }
  if(spent>limit)return false;
  at=step.to;
  if(view.ball.kind==='loose'&&view.ball.cell===at)held=true;
 }
 return standing&&at===path.destination&&spent===path.spent&&held===path.hasBall;
}

export function generateMovementMacros(view:TacticalView,pool:ReturnType<typeof buildDestinationPool>,ledger?:ComputationBudget){
 const context=macroContext(view),actions:MacroAction[]=[];
 let rejected=0,exhausted=false;
 if(context==='normal'){
  for(const entry of pool.entries){
   if(ledger&&!ledger.take('checks')){exhausted=true;break;}
   const path=entry.candidate.path;
   if(!validMacroPath(view,path)||entry.candidate.player!==path.player||entry.candidate.at!==path.destination){rejected++;continue;}
   if(ledger&&!ledger.take('candidates')){exhausted=true;break;}
   const outcomes:('stand'|'recover'|'touchdown')[]=[];
   if(path.steps.some(s=>s.kind==='stand'))outcomes.push('stand');
   if(view.ball.kind==='loose'&&path.hasBall)outcomes.push('recover');
   if(path.hasBall&&coords(path.destination)[0]===view.attackX)outcomes.push('touchdown');
   actions.push(Object.freeze({kind:'move',player:path.player,path,movementCost:path.spent,movementSuccess:path.success,destination:entry,searchTruncated:entry.candidate.searchTruncated,terminalCost:0,resource:null,outcomes:Object.freeze(outcomes)}));
  }
 }
 if(context==='normal'||context==='turnover')actions.push(Object.freeze({kind:'end-turn',reason:context==='turnover'?'turnover':'choice'}));
 return Object.freeze({actions:Object.freeze(actions),diagnostics:Object.freeze({context,rejected,generationTruncated:exhausted,searchTruncated:pool.diagnostics.searchTruncated,selectionTruncated:pool.diagnostics.selectionTruncated,unknownCells:pool.diagnostics.unknownCells})});
}
