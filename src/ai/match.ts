import {cell,neighbors,SKILLS,type Side,type Team} from '../index.js';
import {MatchSession} from '../match/session.js';
import {validateSetup} from '../match/rules.js';
import type {Placement,Drive} from '../match/drive.js';
import {diagnoseTurn,type Level,type TurnDiagnostic} from './search.js';
import {settleDice} from './policy-a.js';
import {teamStats} from '../stats/team.js';
import {ReplayRecorder,makeReplay,type ReplayEnvelope,type ReplayFrame} from '../replay/replay.js';
import {lineupSetup,selectFormation,snapshotLineup,type MatchLineup,type SavedFormation} from './lineup.js';
import { AI_CONFIG, SearchBudget } from './paths.js';
import { playTurnV2, type OffensiveTurnResult } from './v2/index.js';
import {observeStagnation,stagnationLevel,type StagnationMemory} from './v2/stagnation.js';
import {experimentalQuickSnap,experimentalPerfectDefence} from './v2/experimental-kickoff.js';
import {playExperimentalBonus} from './v2/experimental-bonus.js';
import {playExperimentalTurn} from './v2/experimental-turn.js';
import {experimentalLimits} from './v2/experimental-config.js';
import type {ExperimentalState} from './v2/experimental-controller.js';
import {playReferenceBonus} from './v3/bonus.js';
import {playReferenceDecision} from './v3/controller.js';
export type AiVersion='V1'|'V2'|'V2X'|'V3';
export type MatchAiOptions=Readonly<{versions:readonly [AiVersion,AiVersion];v2Budget?:number;v2Budgets?:readonly [number,number]}>;
export type V2MatchTurnDiagnostic=OffensiveTurnResult & {readonly half:number;readonly step:number;readonly side:Side;readonly bonus:boolean;readonly turnCounters:readonly number[];readonly stagnation?:StagnationMemory|null;readonly stagnationLevel?:ReturnType<typeof stagnationLevel>};
const other=(s:Side):Side=>s===0?1:0;
const formation=[[12,5],[12,7],[12,9],[10,3],[10,11],[9,5],[9,9],[7,7],[6,4],[6,10],[4,7]] as const;
export function autoSetup(available:readonly number[],physical:Side):Placement[]{
 const result=[...available].sort((a,b)=>a-b).slice(0,11).map((id,i)=>{const [x,y]=formation[i]!;return {id,cell:cell(physical===0?x:25-x,y)};});
 validateSetup(physical,available.length,result.map(p=>p.cell));return result;
}
export function settleLanding(d:Drive,experimentalReceiver=false):void{
 for(let i=0;d.landingActive&&i<2048;i++){
  if(d.pending){settleDice(d);continue;}
  const choices=[...d.touchbackOptions()];
  if(!choices.length)throw new Error('Retombée sans décision disponible');
  choices.sort((a,b)=>{const score=(id:number)=>{const p=d.player(id);const profile=p.player.profile;
   if(experimentalReceiver&&p.cell!==null){
    const view=d.tacticalView();
    const pressure=view.players.filter(q=>q.side!==p.side&&q.status==='standing'&&q.cell!==null&&neighbors(p.cell!).includes(q.cell)).length;
    return (p.status==='standing'?100:0)+profile.ag*3+profile.ma+Number(profile.skills.includes(SKILLS.SureHands))*2-4*pressure;
   }
   return (p.status==='standing'?100:0)+profile.ag*3+profile.ma+Number(profile.skills.includes(SKILLS.SureHands))*2;};return score(b)-score(a)||a-b;});
  d.awardTouchback(choices[0]!);
 }
 if(d.landingActive)throw new Error('Limite retombée');
}
export type MatchTurnDiagnostic=TurnDiagnostic & {readonly half:number;readonly step:number;readonly turnCounters:readonly number[];readonly strategyId?:string};
export class MatchDiagnosticError extends Error {
 constructor(message:string,readonly diagnostics:readonly MatchTurnDiagnostic[],readonly phase:string,readonly step:number,readonly partial:{events:ReturnType<MatchSession['events']>;frames:readonly ReplayFrame[];score:readonly number[];turns:readonly number[]}|null=null,readonly v2Diagnostics:readonly V2MatchTurnDiagnostic[]=[],readonly v2xDiagnostics:readonly V2XTurnDiagnostic[]=[],readonly v2xBonusDiagnostics:readonly V2XBonusDiagnostic[]=[]){super(message);this.name='MatchDiagnosticError';}
}
export type V2XTurnDiagnostic=Omit<ReturnType<typeof playExperimentalTurn>,'state'>&{readonly side:Side;readonly half:number;readonly step:number};
export type V2XBonusDiagnostic=ReturnType<typeof playExperimentalBonus>&{readonly side:Side;readonly half:number;readonly step:number;readonly turnsBefore:readonly number[];readonly turnsAfter:readonly number[]};
export type MatchDiagnostic={v2xBonusDiagnostics?:readonly V2XBonusDiagnostic[];v2xDiagnostics?:readonly V2XTurnDiagnostic[];score:readonly number[];turns:readonly number[];steps:number;expanded:number;events:ReturnType<MatchSession['events']>;statistics:ReturnType<typeof teamStats>;aiDiagnostics:readonly MatchTurnDiagnostic[];v2Diagnostics?:readonly V2MatchTurnDiagnostic[];aiVersions?:readonly [AiVersion,AiVersion];v2EffectiveBudgets?:readonly [number,number];replay:ReplayEnvelope};
export type MatchProgress={readonly half:number;readonly turns:readonly number[];readonly phase:string;readonly step:number};
export function simulateMatch(teams:readonly [Team,Team],levels:readonly [Level,Level],seed:number,receiver:Side,onProgress?:(progress:MatchProgress)=>void,turnsPerHalf=8,lineups?:readonly [MatchLineup,MatchLineup],aiOptions?:MatchAiOptions):MatchDiagnostic{
 const v2Budget=aiOptions?.v2Budget;
 const v2Budgets=aiOptions?.v2Budgets;
 if(v2Budgets!==undefined&&(v2Budget!==undefined||v2Budgets.length!==2||v2Budgets.some(n=>!Number.isSafeInteger(n)||n<1)))throw Error('Budgets V2 invalides');
 if(v2Budget!==undefined&&(!Number.isSafeInteger(v2Budget)||v2Budget<1))throw Error('Budget V2 invalide');
 const versions=aiOptions?.versions??(['V1','V1'] as const);
 if(versions.length!==2||versions.some(v=>v!=='V1'&&v!=='V2'&&v!=='V2X'&&v!=='V3'))throw new Error('Versions IA invalides');
 const v2xDiagnostics:V2XTurnDiagnostic[]=[];
 const v2xBonusDiagnostics:V2XBonusDiagnostic[]=[];
 const v2Diagnostics:V2MatchTurnDiagnostic[]=[];
 let driveSequence=0;
 const experimentalStates:[ExperimentalState,ExperimentalState]=[{driveId:'0',memory:null,plans:[]},{driveId:'0',memory:null,plans:[]}];
 const stagnation:[StagnationMemory|null,StagnationMemory|null]=[null,null];
 const s=new MatchSession(teams,seed,receiver,turnsPerHalf);let expanded=0;const aiDiagnostics:MatchTurnDiagnostic[]=[];const recorder=new ReplayRecorder(s);
 const snapshots=lineups?[snapshotLineup(teams[0],lineups[0]),snapshotLineup(teams[1],lineups[1])] as const:undefined;
 let active:readonly [SavedFormation,SavedFormation]|undefined;
 const partial=()=>({events:s.events(),frames:recorder.frames(),score:s.score,turns:s.turns});
 const maxSteps=256*Math.ceil(turnsPerHalf/8);
 for(let steps=1;steps<=maxSteps;steps++){
  const phase=s.phase;
  try{
  onProgress?.({half:s.half,turns:[...s.turns],phase,step:steps});
  if(s.phase==='finished'){s.finishFixture();const events=s.events(),score=s.score;recorder.capture('match-end');const result={score,turns:s.turns,steps,expanded,events,statistics:teamStats(events,teams,score),aiDiagnostics,...(aiOptions?{aiVersions:versions,v2Diagnostics,...(versions.includes('V2X')?{v2xDiagnostics,v2xBonusDiagnostics,v2EffectiveBudgets:[v2Budgets?.[0]??v2Budget??AI_CONFIG[levels[0]].budget,v2Budgets?.[1]??v2Budget??AI_CONFIG[levels[1]].budget] as const}:{})}: {})};return {...result,replay:makeReplay(teams,levels,seed,receiver,result,recorder.frames(),turnsPerHalf)};}
  if(s.phase==='setup'||s.phase==='half-time'){
   stagnation[0]=stagnation[1]=null;
   driveSequence++;
   for(const side of [0,1] as const)experimentalStates[side]={driveId:String(driveSequence),memory:null,plans:[]};
   const available=s.prepare();recorder.capture('prepare');if(!available[0].length||!available[1].length){s.emptyRestart();recorder.capture('empty-restart');continue;}
   const physical=s.half===2?other(s.receiver):s.receiver;
   active=snapshots?[selectFormation(snapshots[0],0,s.receiver),selectFormation(snapshots[1],1,s.receiver)]:undefined;
   const setup=active?[lineupSetup(teams[0],active[0],available[0],0,s.half===2?1:0),lineupSetup(teams[1],active[1],available[1],1,s.half===2?0:1)] as const:[autoSetup(available[0],s.half===2?1:0),autoSetup(available[1],s.half===2?0:1)] as const;
   s.drawKickoff(setup,cell(physical===0?6:19,7));recorder.capture('kickoff-draw');
   const k=s.kickoffPending!;
   // Optional kickoff choices use a deterministic conservative policy.
   if(k.effect.kind==='high-kick'&&k.landing!==null&&!setup.flat().some(p=>p.cell===k.landing)){
    const candidates=setup[s.receiver].filter(p=>!setup[other(s.receiver)].some(q=>neighbors(q.cell).includes(p.cell)));
    const quality=(id:number)=>{
     const profile=teams[s.receiver].players[id-s.receiver*16]?.profile;
     return profile?profile.ag*6+Number(profile.skills.includes(SKILLS.Catch))*4+profile.ma:0;
    };
    const id=candidates.sort((a,b)=>(versions[s.receiver]==='V2X'?quality(b.id)-quality(a.id):0)||a.id-b.id)[0]?.id;
    s.resolveKickoff(id===undefined?{}:{highKickId:id});
   }else if(k.effect.kind==='quick-snap'&&versions[s.receiver]==='V2X')s.resolveKickoff({placements:experimentalQuickSnap(setup,s.receiver,k.landing)});
   else if(k.effect.kind==='perfect-defence'&&versions[other(s.receiver)]==='V2X')s.resolveKickoff({placements:experimentalPerfectDefence(setup,other(s.receiver),other(physical),k.landing)});
   else s.resolveKickoff();
   recorder.attach();recorder.capture('kickoff-resolved');
   continue;
  }
  const d=s.drive;if(!d)throw new Error('Drive absent');
  if(d.landingActive){settleLanding(d,versions[s.receiver]==='V2X');continue;}
  const half=s.half,turnCounters=s.turns;
  const tactic=active?.[d.side];
  const matchContext={half,turns:turnCounters,score:s.score,turnsPerHalf,...(tactic?{tactic}:{})};
  if(versions.includes('V2')&&!d.bonusActive){
   const view=d.tacticalView();
   const ball=view.ball;
   const owner=ball.kind==='held'?view.players.find(p=>p.id===ball.player&&p.cell!==null)?.side:undefined;
   for(const side of [0,1] as const)if(owner!==side)stagnation[side]=null;
   if(versions[d.side]==='V2')stagnation[d.side]=observeStagnation(stagnation[d.side],{...view,match:matchContext});
  }
  if(versions[d.side]==='V3'){
    if(d.bonusActive){
     const result=playReferenceBonus(d,matchContext);expanded+=result.expanded;
     if(d.bonusActive)throw new Error('V3 bonus non résolu');
     continue;
    }
    const side=d.side;
    while(!d.closed&&d.scorer===null&&d.side===side){
     const result=playReferenceDecision(d,{half:s.half,turns:s.turns,score:s.score,turnsPerHalf});
     if(result.status!=='executed')throw new Error('V3 decision failed: '+result.status);
     if(result.action.kind==='end-turn'||result.execution.reason==='phase-change'||result.execution.reason==='score')break;
    }
    continue;
   }
   if(versions[d.side]==='V2X'&&d.bonusActive){
   const bonusSide=d.side,bonusHalf=s.half,turnsBefore=[...s.turns];
   const result=playExperimentalBonus(d,new SearchBudget(v2Budgets?.[d.side]??v2Budget??AI_CONFIG[levels[d.side]].budget));
   v2xBonusDiagnostics.push({...result,side:bonusSide,half:bonusHalf,step:steps,turnsBefore,turnsAfter:[...s.turns]});
   expanded+=result.used;
   d.assertConsistent();
   if(d.bonusActive)throw new Error('V2X bonus non résolu');
   continue;
  }
  if(versions[d.side]==='V2X'&&!d.bonusActive){
   const side=d.side;
   const refresh=()=>({half:s.half,turns:s.turns,score:s.score,turnsPerHalf,...(tactic?{tactic}:{})});
   const result=playExperimentalTurn(d,refresh,experimentalStates[side],experimentalLimits(v2Budgets?.[side]??v2Budget??AI_CONFIG[levels[side]].budget));
   experimentalStates[side]=result.state;
   const {state:_,...diagnostic}=result;
   v2xDiagnostics.push({...diagnostic,side,half,step:steps});
   expanded+=result.budget.used.paths;
   d.assertConsistent();
   if(s.phase===phase&&d.side===side&&s.turns[side]===turnCounters[side])throw new MatchDiagnosticError('Tour V2X non résolu : '+result.reason,aiDiagnostics,phase,steps,partial(),v2Diagnostics,v2xDiagnostics,v2xBonusDiagnostics);
   continue;
  }
  if(versions[d.side]==='V2'||versions[d.side]==='V2X'){
   const side=d.side,bonus=d.bonusActive;
   const result=playTurnV2(d,new SearchBudget(v2Budgets?.[side]??v2Budget??AI_CONFIG[levels[side]].budget),matchContext,stagnation[side]?.stalledTurns??0);
   expanded+=result.used;
   v2Diagnostics.push({...result,half,step:steps,side,bonus,turnCounters,stagnation:stagnation[side],stagnationLevel:stagnationLevel(stagnation[side])});
   if(!result.ended)throw new MatchDiagnosticError('Tour V2 bloqué : '+(result.error??result.reason),aiDiagnostics,phase,steps,partial(),v2Diagnostics,v2xDiagnostics,v2xBonusDiagnostics);
   d.assertConsistent();continue;
  }
  const result=diagnoseTurn(d,levels[d.side],undefined,{half,turns:turnCounters,score:s.score,turnsPerHalf,...(tactic?{tactic}:{})});expanded+=result.expanded;
  aiDiagnostics.push({...result,half,step:steps,turnCounters,...(tactic?{strategyId:tactic.strategyId}:{})});
  if(!result.ended)throw new MatchDiagnosticError('Tour bloqué : '+(result.error??result.reason),aiDiagnostics,phase,steps,partial(),v2Diagnostics,v2xDiagnostics,v2xBonusDiagnostics);
  d.assertConsistent();
  }catch(e){if(e instanceof MatchDiagnosticError)throw e;throw new MatchDiagnosticError(e instanceof Error?e.message:String(e),aiDiagnostics,phase,steps,partial(),v2Diagnostics,v2xDiagnostics,v2xBonusDiagnostics);}
 }
 throw new MatchDiagnosticError('Limite de sécurité du match dépassée',aiDiagnostics,s.phase,maxSteps,partial(),v2Diagnostics,v2xDiagnostics,v2xBonusDiagnostics);
}
