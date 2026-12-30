import type {TurnState} from "./activation.js";
import {onPitch,type MatchState,type Player,type Position} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {hasNativeTackleZone,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {nativeCarrierBlockThreat} from "./drefsante-carrier-stage.js";
import {chooseNativeLocalCombat} from "./drefsante-ordinary-decision.js";
import type {NativeDecisionStage} from "./drefsante-dispatch.js";
import type {MacroAction} from "./lugl-actions.js";

export type CarrierProtectionOptions=Readonly<{
 minimumPathProbability:number;
 supporterEligible:(p:Player)=>boolean;
 opponentEligible:(p:Player)=>boolean;
 blockOptions:(p:Player)=>NativeCombatOptions;
 blizzard?:boolean;
}>;
export type CarrierProtectionMetrics=Readonly<{
 immediateBlockThreat:number;
 uncoveredApproaches:number;
 protectedCorners:number;
}>;
export type CarrierProtectionMove=Readonly<{
 action:Extract<MacroAction,{kind:"move"}>;
 before:CarrierProtectionMetrics;
 after:CarrierProtectionMetrics;
 probability:number;
}>;
const corners=(s:MatchState,p:Position)=>neighbours(s,p).filter(q=>q.x!==p.x&&q.y!==p.y);
function neighbours(s:MatchState,p:Position):Position[]{
 const out:Position[]=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const q={x:p.x+dx,y:p.y+dy};
  if((dx||dy)&&onPitch(s,q))out.push(q);
 }
 return out;
}
const ownCarrier=(t:TurnState)=>{
 const b=t.match.ball;
 return b.kind==="carried"?t.match.players.find(p=>p.id===b.playerId&&p.side===t.match.activeSide&&p.position&&p.posture==="standing"):undefined;
};
const opponents=(s:MatchState,p:Player,options:CarrierProtectionOptions)=>s.players.filter(q=>q.side!==p.side&&hasNativeTackleZone(q)&&options.opponentEligible(q));
/** V4 protection evaluator. Approach counts are a geometric upper bound,
 * not a prediction of legal blitz paths or an exact reference-bot score.
 * Immediate ordinary-block risk is assessed separately by existing R4 metrics. */
export function assessCarrierProtection(t:TurnState,carrier:Player,options:CarrierProtectionOptions):CarrierProtectionMetrics{
 const s=t.match,here=carrier.position;
 if(!here)throw new Error("carrier protection requires a positioned carrier");
 const enemies=opponents(s,carrier,options);
 const allies=s.players.filter(p=>p.id!==carrier.id&&p.side===carrier.side&&hasNativeTackleZone(p));
 const empty=(q:Position)=>!s.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y);
 const threatened=(q:Position)=>enemies.some(p=>distance(p.position!,q)<=Math.max(0,p.ma+(p.skills.includes("Sprint")?3:2)-1));
 const uncoveredApproaches=neighbours(s,here).filter(q=>empty(q)&&threatened(q)&&!allies.some(p=>distance(p.position!,q)===1)).length;
 const protectedCorners=corners(s,here).filter(q=>allies.some(p=>distance(p.position!,q)===0)).length;
 const eligible=new Set(enemies.map(p=>p.id));
 return {immediateBlockThreat:nativeCarrierBlockThreat(t,carrier,p=>eligible.has(p.id),options.blockOptions),uncoveredApproaches,protectedCorners};
}
/** Positive means a better protected carrier. Prioritize direct risk, then
 * geometric open approaches, then occupied standing corners. */
export function compareCarrierProtection(a:CarrierProtectionMetrics,b:CarrierProtectionMetrics):number{
 return b.immediateBlockThreat-a.immediateBlockThreat||b.uncoveredApproaches-a.uncoveredApproaches||a.protectedCorners-b.protectedCorners;
}
/** Search every reachable unoccupied neighbouring square for every eligible
 * standing teammate. Evaluate a projected immutable board, not the current
 * geometry alone. Only direct risk/approach improvement justifies moving. */
export function chooseCarrierProtectionMove(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:CarrierProtectionOptions,cache=new ReachCache()):CarrierProtectionMove|undefined{
 if(t.activation)return undefined;
 if(!Number.isFinite(options.minimumPathProbability)||options.minimumPathProbability<=0||options.minimumPathProbability>1)throw new Error("invalid protection path threshold");
 const carrier=ownCarrier(t),s=t.match;
 if(!carrier?.position)return undefined;
 const before=assessCarrierProtection(t,carrier,options);
 if(before.immediateBlockThreat===0&&before.uncoveredApproaches===0)return undefined;
 const squares=neighbours(s,carrier.position).filter(q=>!s.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y));
 let best:CarrierProtectionMove|undefined;
 for(const p of s.players){
  if(p.side!==s.activeSide||p.id===carrier.id||p.used||!hasNativeTackleZone(p)||!exclusions.allows(p.id,"move")||!options.supporterEligible(p))continue;
  const paths=cache.drefsante(s,p.id,{blizzard:options.blizzard??false}).bestPaths;
  for(const q of squares){
   const path=paths.get(q.y*s.width+q.x);
   if(!path||path.probability<options.minimumPathProbability)continue;
   const projected:TurnState={...t,match:{...s,players:s.players.map(a=>a.id===p.id?{...a,position:q,used:true}:a)}};
   const after=assessCarrierProtection(projected,carrier,options);
   const improves=after.immediateBlockThreat<before.immediateBlockThreat||(after.immediateBlockThreat===before.immediateBlockThreat&&after.uncoveredApproaches<before.uncoveredApproaches);
   if(!improves)continue;
   const candidate:CarrierProtectionMove={action:{kind:"move",playerId:p.id,path:reconstructReachEdges(path)},before,after,probability:path.probability};
   const preference=best?compareCarrierProtection(after,best.after):1;
   if(!best||preference>0||(preference===0&&candidate.probability>best.probability))best=candidate;
  }
 }
 return best;
}
type LocalCombatOptions=Parameters<typeof chooseNativeLocalCombat>[2];
export type CarrierProtectionStageOptions=CarrierProtectionOptions&Readonly<{
 /** The enclosing policy controls whether ordinary combat is attempted before
  * support. Special attacks and activation contexts are explicitly supplied. */
 combat?:Readonly<{options:LocalCombatOptions;attackerEligible:(p:Player)=>boolean}>;
}>;
/** D05 V4 policy: clear an immediate threat using the existing admissibility
 * gates when combat is enabled, otherwise move a supporter if protection
 * actually improves. Caller controls its order relative to scoring. */
export function createCarrierProtectionStage(options:CarrierProtectionStageOptions,cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action||t.activation||s.context.possession!=="own")return s;
  const carrier=ownCarrier(t);
  if(!carrier?.position)return s;
  if(options.combat){
   const here=carrier.position;
   const targetIds=new Set(opponents(t.match,carrier,options).filter(p=>distance(p.position!,here)===1&&(!options.combat?.options.targetIds||options.combat.options.targetIds.has(p.id))).map(p=>p.id));
   if(targetIds.size){
    const exclusions=new DrefsanteDecisionExclusions();
    exclusions.merge(s.exclusions);
    for(const p of t.match.players)if(p.side===carrier.side&&(p.id===carrier.id||!options.combat.attackerEligible(p))){
     exclusions.release(p.id);
     exclusions.addException(p,"carrier protection: reserved or ineligible");
    }
    const result=chooseNativeLocalCombat(t,exclusions,{...options.combat.options,targetIds},cache);
    const action=result?.action;
    // Block preparation has its own branch-specific exception bypass. This
    // protection stage preserves the enclosing decision's reservations.
    if(action&&action.kind!=="endTurn"&&action.playerId!==carrier.id){
     const actor=t.match.players.find(p=>p.id===action.playerId);
     const block=action.kind==="block"||action.kind==="jumpUpBlock"||action.kind==="blitz";
     if(actor&&s.exclusions.allows(actor.id,block?"block":"move")&&(block?options.combat.attackerEligible(actor):action.kind==="move"&&options.supporterEligible(actor)))return {...s,action};
    }
   }
  }
  const support=chooseCarrierProtectionMove(t,s.exclusions,options,cache);
  return support?{...s,action:support.action}:s;
 };
}
