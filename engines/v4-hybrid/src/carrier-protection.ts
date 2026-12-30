import type {TurnState} from "./activation.js";
import {onPitch,type MatchState,type Player,type Position} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {hasNativeTackleZone,estimateNativeCombat,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {nativeCarrierBlockThreat,createBoardCarrierDispatcher,type BoardCarrierDispatchDependencies,type CarrierCandidate} from "./drefsante-carrier-stage.js";
import {chooseNativeLocalCombat} from "./drefsante-ordinary-decision.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import type {MacroAction} from "./lugl-actions.js";

export type CarrierProtectionOptions=Readonly<{
 minimumPathProbability:number;
 supporterEligible:(p:Player)=>boolean;
 /** Required when allowing an activation-risk player to reposition. */
 supporterActivationProbability?:(p:Player)=>number|undefined;
 /** Optional separate activation gate. When absent, the path threshold applies to joint activation and movement success. */
 minimumSupporterActivationProbability?:number;
 opponentEligible:(p:Player)=>boolean;
 /** Optional minimum probability for a forecast route to shape protection. */
 minimumThreatPathProbability?:number;
 /** Optional future-turn policy may admit prone players with a legal rise. */
 blitzOpponentEligible?:(p:Player)=>boolean;
 blockOptions:(p:Player)=>NativeCombatOptions;
 blizzard?:boolean;
}>;
export type CarrierProtectionMetrics=Readonly<{
 immediateBlockThreat:number;
 blitzThreat:number;
 reachableApproaches:number;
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
const opponentHasTurn=(s:MatchState,p:Player)=>s.activeSide!==p.side||s.turns[p.side===0?1:0]<8;
const skill=(p:Player,name:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===name.toLowerCase());
const standCost=(p:Player)=>p.posture==="prone"&&!skill(p,"JumpUp")?3:0;
const opponents=(s:MatchState,p:Player,options:CarrierProtectionOptions)=>s.players.filter(q=>q.side!==p.side&&hasNativeTackleZone(q)&&options.opponentEligible(q));
export type CarrierBlitzThreat=Readonly<{
 attackerId:string;approach:Position;path:Extract<MacroAction,{kind:"move"}>["path"];
 pathProbability:number;strikeEstimate:number;weightedThreat:number;
}>;
/** Forecast ordinary blitz threats for the opposing turn. Each approach must
 * have a retained reachable route AND reserve one movement point for the
 * strike. Score all affordable alternatives, not only the best move path.
 * This is a tactical estimate, not the physical joint knockout projection. */
export function enumerateCarrierBlitzThreats(t:TurnState,carrier:Player,options:CarrierProtectionOptions,cache=new ReachCache()):readonly CarrierBlitzThreat[]{
 const s=t.match,here=carrier.position;
 if(!here||!opponentHasTurn(s,carrier))return [];
 const minimum=options.minimumThreatPathProbability??0;
 if(!Number.isFinite(minimum)||minimum<0||minimum>1)throw new Error("invalid threat path threshold");
 const out:CarrierBlitzThreat[]=[];
 const empty=(q:Position)=>!s.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y);
 for(const enemy of s.players){
  if(enemy.side===carrier.side||!enemy.position||enemy.posture==="stunned"||!(options.blitzOpponentEligible??options.opponentEligible)(enemy))continue;
  const spent=standCost(enemy);
  const limit=enemy.ma+(enemy.skills.includes("Sprint")?3:2);
  if(spent+1>limit||distance(enemy.position,here)>limit-spent)continue;
  const standing:Player={...enemy,posture:"standing",distracted:false};
  const board:MatchState=enemy.posture==="standing"&&!enemy.distracted?s:{...s,players:s.players.map(p=>p.id===enemy.id?standing:p)};
  let reach:ReturnType<ReachCache["drefsante"]>|undefined;
  const combat=options.blockOptions(enemy);
  const blizzard=options.blizzard??combat.blizzard??false;
  for(const q of neighbours(s,here)){
   const same=distance(enemy.position,q)===0;
   if(!same&&(!empty(q)||distance(enemy.position,q)+spent+1>limit))continue;
   let nodes:readonly ReachNode[];
   if(same)nodes=[{position:q,steps:0,probability:1,previous:null}];
   else{
    reach??=cache.drefsante(board,enemy.id,{spent,blizzard,...(combat.sureFeetUsed===undefined?{}:{sureFeetUsed:combat.sureFeetUsed}),...(combat.proUsed===undefined?{}:{proUsed:combat.proUsed})});
    const key=q.y*s.width+q.x,best=reach.bestPaths.get(key);
    nodes=[...(best?[best]:[]),...(reach.alternatives.get(key)??[])];
   }
   if(!nodes.length)continue;
   const attacker:Player={...standing,position:q};
   const projected:TurnState={...t,match:{...s,players:s.players.map(p=>p.id===enemy.id?attacker:p)}};
   let best:CarrierBlitzThreat|undefined;
   for(const node of nodes){
    if(spent+node.steps+1>limit||node.probability<=0||node.probability<minimum)continue;
    const strike=estimateNativeCombat(projected,attacker,carrier,q,true,{...combat,blizzard,
     gfi:spent+node.steps+1>enemy.ma,sureFeetUsed:combat.sureFeetUsed||spent+node.steps>enemy.ma}).putKo;
    const threat:CarrierBlitzThreat={attackerId:enemy.id,approach:q,path:reconstructReachEdges(node),
     pathProbability:node.probability,strikeEstimate:strike,weightedThreat:node.probability*strike};
    if(!best||threat.weightedThreat>best.weightedThreat)best=threat;
   }
   if(best)out.push(best);
  }
 }
 return out;
}
/** Evaluate direct ordinary combat and path-backed blitz exposure separately.
 * Guarded but reachable approaches remain in blitzThreat; the uncovered count
 * is only a secondary spatial metric. */
export function assessCarrierProtection(t:TurnState,carrier:Player,options:CarrierProtectionOptions,cache=new ReachCache()):CarrierProtectionMetrics{
 const s=t.match,here=carrier.position;
 if(!here)throw new Error("carrier protection requires a positioned carrier");
 const enemies=opponentHasTurn(s,carrier)?opponents(s,carrier,options):[];
 const allies=s.players.filter(p=>p.id!==carrier.id&&p.side===carrier.side&&hasNativeTackleZone(p));
 const empty=(q:Position)=>!s.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y);
 const blitzes=enumerateCarrierBlitzThreats(t,carrier,options,cache);
 const reachable=neighbours(s,here).filter(q=>empty(q)&&blitzes.some(b=>distance(b.approach,q)===0));
 const uncoveredApproaches=reachable.filter(q=>!allies.some(p=>distance(p.position!,q)===1)).length;
 const blitzThreat=blitzes.reduce((maximum,b)=>Math.max(maximum,b.weightedThreat),0);
 const protectedCorners=corners(s,here).filter(q=>allies.some(p=>distance(p.position!,q)===0)).length;
 const eligible=new Set(enemies.map(p=>p.id));
 return {immediateBlockThreat:nativeCarrierBlockThreat(t,carrier,p=>eligible.has(p.id),options.blockOptions),blitzThreat,reachableApproaches:reachable.length,uncoveredApproaches,protectedCorners};
}
/** Positive means a better protected carrier. Prioritize direct risk, then
 * weighted blitz risk, uncovered/total approaches and standing corners. */
export function compareCarrierProtection(a:CarrierProtectionMetrics,b:CarrierProtectionMetrics):number{
 return b.immediateBlockThreat-a.immediateBlockThreat||b.blitzThreat-a.blitzThreat||b.uncoveredApproaches-a.uncoveredApproaches||b.reachableApproaches-a.reachableApproaches||a.protectedCorners-b.protectedCorners;
}
/** Preserve standing diagonal guards while the carrier is exposed. An existing
 * reservation is never relaxed, and ordinary combat remains available. */
export function reserveCarrierCornerGuards(t:TurnState,carrier:Player,exclusions:DrefsanteDecisionExclusions,options:CarrierProtectionOptions,cache=new ReachCache()):void{
 if(!carrier.position||!opponentHasTurn(t.match,carrier))return;
 const metrics=assessCarrierProtection(t,carrier,options,cache);
 if(metrics.immediateBlockThreat===0&&metrics.blitzThreat===0)return;
 const diagonal=corners(t.match,carrier.position);
 for(const p of t.match.players){
  if(p.side!==carrier.side||p.used||!p.position||!hasNativeTackleZone(p)||!exclusions.allows(p.id,"move"))continue;
  if(diagonal.some(q=>distance(q,p.position!)===0))exclusions.addExceptionButNotForBlock(p,"carrier corner guard");
 }
}
/** Search every reachable unoccupied neighbouring square for every eligible
 * eligible teammate, including a budgeted rise. Evaluate a projected immutable board, not the current
 * geometry alone. Only risk/approach improvement or a safe structural reinforcement justifies moving. */
export function chooseCarrierProtectionMove(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:CarrierProtectionOptions,cache=new ReachCache()):CarrierProtectionMove|undefined{
 if(t.activation)return undefined;
 if(!Number.isFinite(options.minimumPathProbability)||options.minimumPathProbability<=0||options.minimumPathProbability>1)throw new Error("invalid protection path threshold");
 const carrier=ownCarrier(t),s=t.match;
 if(!carrier?.position)return undefined;
 const before=assessCarrierProtection(t,carrier,options,cache);
 const activationFloor=options.minimumSupporterActivationProbability;
 if(activationFloor!==undefined&&(!Number.isFinite(activationFloor)||activationFloor<0||activationFloor>1))throw new Error("invalid supporter activation threshold");
 // A maximum alone can hide a second attacker whose direct strike could
 // be weakened. This sum is an exposure index, not a joint probability.
 const directExposure=(board:TurnState)=>opponents(board.match,carrier,options)
  .filter(e=>distance(e.position!,carrier.position!)===1)
  .reduce((sum,e)=>sum+estimateNativeCombat(board,e,carrier,e.position!,false,options.blockOptions(e)).putKo,0);
 const beforeDirectExposure=directExposure(t);
 if(before.immediateBlockThreat===0&&before.blitzThreat===0&&before.uncoveredApproaches===0)return undefined;
 const here=carrier.position;
 // Screen the dominant approach axis of nearby eligible threats. Normalizing
 // each displacement prevents a more distant opponent dominating the screen.
 let threatX=0,threatY=0;
 for(const enemy of opponents(s,carrier,options)){
  const q=enemy.position!;
  const d=distance(here,q);
  if(d===0||d>enemy.ma+(enemy.skills.includes("Sprint")?3:2))continue;
  threatX+=(q.x-here.x)/d;
  threatY+=(q.y-here.y)/d;
 }
 const safeScreen=(m:CarrierProtectionMetrics)=>m.immediateBlockThreat<=before.immediateBlockThreat&&m.blitzThreat<=before.blitzThreat;
 const horizontal=Math.abs(threatX)>=Math.abs(threatY);
 const frontage=(q:Position)=>horizontal?Math.sign(threatX)*(q.x-here.x):Math.sign(threatY)*(q.y-here.y);
 // A paired flank screen can leave the opposite side clear for a later
 // carrier escape. Count only existing standing diagonal guards; never
 // count the moving player as its own partner. This is a geometric policy,
 // not a lookup of reference destinations.
 const flankPair=(q:Position,actor:string)=>{
  if(q.x===here.x||q.y===here.y)return 0;
  return s.players.some(p=>p.id!==actor&&p.side===carrier.side&&hasNativeTackleZone(p)&&p.position&&
   (horizontal?p.position.y===q.y&&p.position.x===2*here.x-q.x:p.position.x===q.x&&p.position.y===2*here.y-q.y))?1:0;
 };
 const noExtraExposure=(m:CarrierProtectionMetrics)=>safeScreen(m)&&m.uncoveredApproaches<=before.uncoveredApproaches&&m.reachableApproaches<=before.reachableApproaches;
 const squares=neighbours(s,here).filter(q=>!s.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y));
 let best:CarrierProtectionMove|undefined;
 let bestDirectExposure=Infinity;
 for(const p of s.players){
  if(p.side!==s.activeSide||p.id===carrier.id||p.used||!p.position||p.posture==="stunned"||skill(p,"BallAndChain")||!exclusions.allows(p.id,"move")||!options.supporterEligible(p))continue;
  const activationRisk=p.distracted||["BoneHead","ReallyStupid","WildAnimal","TakeRoot","BloodLust"].some(k=>skill(p,k));
  const activation=options.supporterActivationProbability?.(p)??(activationRisk?undefined:1);
  if(activation===undefined)continue;
  if(!Number.isFinite(activation)||activation<0||activation>1)throw new Error("invalid supporter activation probability");
  if(activation<(activationFloor??options.minimumPathProbability))continue;
  const spent=standCost(p);
  if(spent>p.ma+(p.skills.includes("Sprint")?3:2))continue;
  const standing:Player={...p,posture:"standing",distracted:false};
  const board=p.posture==="standing"&&!p.distracted?s:{...s,players:s.players.map(a=>a.id===p.id?standing:a)};
  const paths=cache.drefsante(board,p.id,{spent,blizzard:options.blizzard??false}).bestPaths;
  for(const q of squares){
   const path=paths.get(q.y*s.width+q.x);
   const probability=(path?.probability??0)*activation;
   if(!path||(activationFloor===undefined?probability:path.probability)<options.minimumPathProbability)continue;
   const projected:TurnState={...t,match:{...s,players:s.players.map(a=>a.id===p.id?{...standing,position:q,used:true}:a)}};
   const after=assessCarrierProtection(projected,carrier,options,cache);
   const afterDirectExposure=directExposure(projected);
   const improvesSecondaryStrike=safeScreen(after)&&afterDirectExposure<beforeDirectExposure-1e-9;
   const improvesRisk=(before.immediateBlockThreat-after.immediateBlockThreat||before.blitzThreat-after.blitzThreat||before.uncoveredApproaches-after.uncoveredApproaches||before.reachableApproaches-after.reachableApproaches)>0;
   // Structural reinforcement is also useful if an existing guard has
   // already reduced the attack metrics as far as a second guard can.
   // Do not exchange greater measurable exposure for an extra corner.
   const reinforces=safeScreen(after)&&after.uncoveredApproaches<=before.uncoveredApproaches&&after.reachableApproaches<=before.reachableApproaches&&after.protectedCorners>before.protectedCorners;
   const improves=improvesRisk||reinforces||improvesSecondaryStrike;
   if(!improves)continue;
   const candidate:CarrierProtectionMove={action:{kind:"move",playerId:p.id,path:reconstructReachEdges(path)},before,after,probability};
   // A diagonal guard closes a corner and covers neighbouring approaches.
   // Prefer forming that screen over purely orthogonal coverage when both
   // candidates keep immediate and forecast strike risk at or below baseline.
   // The general progression/combat risk comparator is deliberately unchanged.
   const safePair=best&&safeScreen(after)&&safeScreen(best.after);
   const otherDestination=best?.action.path.at(-1)?.destination;
   const preference=best?(
    best.after.immediateBlockThreat-after.immediateBlockThreat||
    (safePair?bestDirectExposure-afterDirectExposure:0)||
    (safePair?after.protectedCorners-best.after.protectedCorners:0)||
    (safePair&&otherDestination&&after.protectedCorners>before.protectedCorners?frontage(q)-frontage(otherDestination):0)||
    // Only prefer a compact flank over distributed coverage when both
    // options improve or preserve baseline exposure, have the same direct
    // and weighted blitz risk, and increase the number of guarded corners.
    (otherDestination&&noExtraExposure(after)&&noExtraExposure(best.after)&&after.blitzThreat===best.after.blitzThreat&&after.protectedCorners===best.after.protectedCorners&&after.protectedCorners>before.protectedCorners?
     flankPair(q,p.id)-flankPair(otherDestination,best.action.playerId):0)||
    // Between two guards achieving equivalent strike risk and a safe
    // formation, prefer the lower movement cost; use spatial exposure
    // as the remaining discriminator when movement costs tie.
    (best.action.playerId!==p.id&&noExtraExposure(after)&&noExtraExposure(best.after)&&after.blitzThreat===best.after.blitzThreat&&afterDirectExposure===bestDirectExposure&&after.protectedCorners===best.after.protectedCorners&&candidate.probability===best.probability?best.action.path.length-candidate.action.path.length:0)||
    compareCarrierProtection(after,best.after)
   ):1;
   if(!best||preference>0||(preference===0&&candidate.probability>best.probability)){best=candidate;bestDirectExposure=afterDirectExposure;}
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
function chooseProtectiveCombat(t:TurnState,s:NativeDecisionState,carrier:Player,options:CarrierProtectionStageOptions,cache:ReachCache):MacroAction|undefined{
 if(!carrier.position||!opponentHasTurn(t.match,carrier))return undefined;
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
     if(actor&&s.exclusions.allows(actor.id,block?"block":"move")&&(block?options.combat.attackerEligible(actor):action.kind==="move"&&options.supporterEligible(actor)))return action;
    }
   }
  }
 return undefined;
}
/** D05 V4 policy: clear an immediate threat using the existing admissibility
 * gates when combat is enabled, otherwise move a supporter if protection
 * actually improves. Caller controls its order relative to scoring. */
export function createCarrierProtectionStage(options:CarrierProtectionStageOptions,cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action||t.activation||s.context.possession!=="own")return s;
  const carrier=ownCarrier(t);
  if(!carrier?.position)return s;
  reserveCarrierCornerGuards(t,carrier,s.exclusions,options,cache);
  const combat=chooseProtectiveCombat(t,s,carrier,options,cache);
  if(combat)return {...s,action:combat};
  const support=chooseCarrierProtectionMove(t,s.exclusions,options,cache);
  return support?{...s,action:support.action}:s;
 };
}

/** Compare the projected end square of a non-scoring progression with the
 * best admissible protection move. Do not postpone a certain score or safe
 * stalling: the caller invokes this only at the progression decision point. */
export function prepareCarrierProtectionBeforeProgression(t:TurnState,s:NativeDecisionState,move:CarrierCandidate,options:CarrierProtectionStageOptions,cache=new ReachCache()):NativeDecisionState{
 if(s.action||t.activation||move.action.kind!=="move")return s;
 const carrier=ownCarrier(t),destination=move.action.path.at(-1)?.destination;
 if(!carrier?.position||!destination||move.action.playerId!==carrier.id||move.inTouchdown)return s;
 const advanced:Player={...carrier,position:destination,used:true};
 const projected:TurnState={...t,match:{...t.match,players:t.match.players.map(p=>p.id===carrier.id?advanced:p)}};
 const progression=assessCarrierProtection(projected,advanced,options,cache);
 if(move.safeExecution&&progression.immediateBlockThreat===0&&progression.blitzThreat===0)return s;
 reserveCarrierCornerGuards(t,carrier,s.exclusions,options,cache);
 const support=chooseCarrierProtectionMove(t,s.exclusions,options,cache);
 if(support&&compareCarrierProtection(support.after,progression)>0)return {...s,action:support.action};
 // An admissible local strike may clear an immediate threat before a risky
 // escape. Safe progress with no direct threat is not delayed for combat.
 if(!move.safeExecution&&options.combat&&assessCarrierProtection(t,carrier,options,cache).immediateBlockThreat>0){
  const combat=chooseProtectiveCombat(t,s,carrier,options,cache);
  if(combat)return {...s,action:combat};
 }
 return s;
}
export type ProtectedCarrierDispatchDependencies=BoardCarrierDispatchDependencies&Readonly<{protection:CarrierProtectionStageOptions}>;
/** D05 integrated order: urgent scoring/stalling and other D03 decisions,
 * protection versus ordinary progression, then support fallback for a carrier
 * unable to act. Other possession branches retain explicit caller order. */
export function createProtectedCarrierDispatcher(d:ProtectedCarrierDispatchDependencies,cache=new ReachCache()):(t:TurnState)=>MacroAction{
 const protection=createCarrierProtectionStage(d.protection,cache);
 return createBoardCarrierDispatcher({...d,carrier:{...d.carrier,beforeProgression:(t,s,move)=>{
  const prior=d.carrier.beforeProgression?.(t,s,move)??s;
  return prepareCarrierProtectionBeforeProgression(t,prior,move,d.protection,cache);
 }},ownAfterCarrier:[protection,...d.ownAfterCarrier]},cache);
}
