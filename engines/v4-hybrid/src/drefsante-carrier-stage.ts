import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import {assessNativeSquareSafety} from "./drefsante-square-safety.js";
import {nativeCarrierTouchdownProposal} from "./drefsante-touchdown.js";
import {hasNativeTackleZone,estimateNativeCombat,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {nativeMinMovement} from "./drefsante-distance.js";
import type {NativeSquareSafety} from "./drefsante-square-safety.js";
import type {MatchState,Player,Position} from "./state.js";
import {nativeCarrierSupport,nativeCarrierOpponentDistance} from "./drefsante-carrier-support.js";
import type {TurnState} from "./activation.js";
import {composeNativeDecisionStages,dispatchNativeTactics,type NativeDecisionState,type NativeDecisionStage,type NativeDispatchStages} from "./drefsante-dispatch.js";
import type {NativeStallingCandidate} from "./drefsante-carrier-stalling.js";
import {selectNativeStallingSquare} from "./drefsante-carrier-stalling.js";
import {selectNativeProgressionSquare,type NativeCarrierThreat} from "./drefsante-carrier-progression.js";
import type {NativeCarrierSquare} from "./drefsante-carrier-comparator.js";
import type {NativeTouchdownProposal} from "./drefsante-touchdown.js";
import {acceptsCarrierTouchdown} from "./drefsante-tactical-context.js";
import type {MacroAction} from "./lugl-actions.js";

import {nativeCarrierSafety,type NativeCarrierSafetyInputs} from "./drefsante-carrier-safety.js";

export type CarrierCandidate=NativeStallingCandidate&Readonly<{action:MacroAction}>;
/** Construct candidate safety fields from the native predicate inputs. */
export function buildCarrierCandidate(
 candidate:Omit<CarrierCandidate,"safeExecution"|"nextBorderReachable">,
 safety:NativeCarrierSafetyInputs
):CarrierCandidate{
 return {...candidate,...nativeCarrierSafety(safety)};
}
/** Native scoring projection for a standing carrier. A candidate destination
 * consumes this activation; the current square can retain its remaining movement.
 * Counters are explicit to preserve native movement/GFI state.
 */
export function nativeCarrierScoringProjection(
 state:MatchState,carrier:Player,square:Position,
 activationDone:boolean,movementSpent:number,remainingGfi:number
):Readonly<{distanceToScore:number;turnsToScore:number;gfiToScore:number;canScoreBeforeEnd:boolean}>{
 if(carrier.posture!=="standing"||carrier.ma<=0)throw new Error("invalid standing carrier");
 const distanceToScore=carrier.side===0?state.width-1-square.x:square.x;
 const done=activationDone||carrier.used||carrier.position?.x!==square.x||carrier.position?.y!==square.y;
 const normal=done?0:carrier.ma-movementSpent;
 const total=done?0:normal+remainingGfi;
 const future=carrier.ma+(carrier.skills.includes("Sprint")?3:2);
 let turnsToScore=0,gfiToScore=0;
 if(distanceToScore>0){
  if(total>=distanceToScore)gfiToScore=Math.max(0,distanceToScore-normal);
  else{
   const normalDistance=distanceToScore-Math.max(0,normal);
   turnsToScore=Math.ceil((distanceToScore-Math.max(0,total))/future);
   if(turnsToScore<Math.ceil(normalDistance/carrier.ma))gfiToScore=normalDistance-turnsToScore*carrier.ma;
  }
 }
 return {distanceToScore,turnsToScore,gfiToScore,canScoreBeforeEnd:turnsToScore<9-state.turns[carrier.side]};
}
/** Native border exposure: an inward teammate protects each edge independently. */
export function nativeCarrierInBorder(state:MatchState,carrier:Player,square:Position):boolean{
 if(carrier.skills.some(s=>["Stand Firm","StandFirm","Side Step","SideStep"].includes(s)))return false;
 const teammate=(x:number,y:number)=>state.players.some(p=>p.id!==carrier.id&&p.side===carrier.side&&p.position?.x===x&&p.position?.y===y);
 const {x,y}=square;
 return (x===0&&!teammate(x+1,y))||(x===state.width-1&&!teammate(x-1,y))
 ||(y===0&&!teammate(x,y+1))||(y===state.height-1&&!teammate(x,y-1));
}
/** Native risk-free reach using minimum movement and total opposing tackle zones. */
export function nativeCarrierUnreachableWithoutRisk(
 state:MatchState,carrier:Player,square:Position
):boolean{
 const inOppositeTackleZone=(player:Player)=>state.players.some(q=>q.side!==player.side&&hasNativeTackleZone(q)&&q.position!==null&&player.position!==null&&Math.max(Math.abs(q.position.x-player.position.x),Math.abs(q.position.y-player.position.y))===1);
 const occupied=(q:Position)=>state.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y);
 return !state.players.some(p=>p.side!==carrier.side&&p.position!==null
  &&p.posture!=="stunned"&&!inOppositeTackleZone(p)
  &&nativeMinMovement(p.position,square,occupied,true)<=p.ma-(p.posture==="prone"?3:0));
}
/** Only empty neighbours present in the native reachable candidate list
 * participate in the stalling safety gate. Missing neighbours are ignored. */
export function nativeCarrierAllNeighboursSafe(
 state:MatchState,exposure:NativeSquareSafety,reachable:readonly NativeSquareSafety[]
):boolean{
 if(exposure.security!=="SAFE")return false;
 const square=exposure.square;
 return !reachable.some(e=>e.security!=="SAFE"
  &&Math.max(Math.abs(e.square.x-square.x),Math.abs(e.square.y-square.y))===1
  &&!state.players.some(p=>p.position?.x===e.square.x&&p.position?.y===e.square.y));
}
/** Native stalling correction substitutes an unoccupied inward square for TD. */
export function nativeCorrectStallingPath(state:MatchState,carrier:Player,path:readonly Position[]):Position[]{
 const end=carrier.side===0?state.width-1:0;
 return path.map(p=>{
  if(p.x!==end)return p;
  const inward={x:end===0?1:state.width-2,y:p.y};
  return state.players.some(q=>q.position?.x===inward.x&&q.position?.y===inward.y)?p:inward;
 });
}
type CarrierGeometryKeys="friendlyNeighbours"|"standingCorners"|"usedStandingCorners"|"opponentDistance"|"opponentDistanceIncludingStunned"|"absoluteOpponentDistanceIncludingStunned";
/** Build candidate geometry from the board rather than accepting caller estimates.
 * Remaining tactical metrics are still explicit inputs until native qualification.
 */
export function buildBoardCarrierCandidate(
 state:MatchState,carrier:Player,square:Position,
 candidate:Omit<CarrierCandidate,CarrierGeometryKeys|"safeExecution"|"nextBorderReachable"|"distanceToScore"|"turnsToScore"|"gfiToScore"|"canScoreBeforeEnd"|"contacts"|"inTouchdown"|"safe"|"opponentsWithinTwo"|"unreachableWithoutRisk"|"allNeighboursSafe">,
 safety:Omit<NativeCarrierSafetyInputs,"destinationSafe"|"inBorder">,checkDiagonal:boolean,
 movementSpent:number,remainingGfi:number,exposure:NativeSquareSafety,reachable:readonly NativeSquareSafety[]
):CarrierCandidate{
 if(exposure.square.x!==square.x||exposure.square.y!==square.y)throw new Error("carrier exposure square mismatch");
 return buildCarrierCandidate({...candidate,contacts:exposure.contact.length,allNeighboursSafe:nativeCarrierAllNeighboursSafe(state,exposure,reachable),unreachableWithoutRisk:nativeCarrierUnreachableWithoutRisk(state,carrier,square),opponentsWithinTwo:state.players.filter(p=>p.side!==carrier.side&&p.posture!=="stunned"&&p.position!==null&&Math.max(Math.abs(p.position.x-square.x),Math.abs(p.position.y-square.y))<=2).length,safe:exposure.security==="SAFE",inTouchdown:exposure.distanceFromTouchdown===0,...nativeCarrierSupport(state,carrier,square),
 ...nativeCarrierOpponentDistance(state,carrier,square,checkDiagonal),
 ...nativeCarrierScoringProjection(state,carrier,square,true,movementSpent,remainingGfi)},{...safety,inBorder:nativeCarrierInBorder(state,carrier,square),destinationSafe:exposure.security==="SAFE"});
}
export function correctNativeCarrierStallingAction(t:TurnState,action:MacroAction):MacroAction{
 if(action.kind!=="move")throw new Error("stalling requires a move action");
 const carrier=t.match.players.find(p=>p.id===action.playerId);
 if(!carrier)throw new Error("missing stalling carrier");
 const destinations=nativeCorrectStallingPath(t.match,carrier,action.path.map(e=>e.destination));
 return {...action,path:action.path.map((e,i)=>({...e,destination:destinations[i]!}))};
}
export type CarrierAssessment=Readonly<{
 movement:number;activationCanFail:boolean;lastTeamToPlay:boolean;
 candidates:readonly CarrierCandidate[];current:NativeCarrierSquare;
 threat:NativeCarrierThreat;touchdown:NativeTouchdownProposal|undefined;
}>;
/** Native threat aggregation uses maximum PutKo, not turnover or physical KO.
 * Eligibility is explicit pending qualification of the native filter lambdas. */
export function nativeCarrierBlockThreat(
 t:TurnState,defender:Player,eligible:(attacker:Player)=>boolean,
 options:(attacker:Player)=>NativeCombatOptions
):number{
 if(!defender.position)return 0;
 const target=defender.position;
 let maximum=0;
 for(const attacker of t.match.players){
  if(attacker.side===defender.side||!attacker.position||!eligible(attacker))continue;
  if(Math.max(Math.abs(attacker.position.x-target.x),Math.abs(attacker.position.y-target.y))!==1)continue;
  maximum=Math.max(maximum,estimateNativeCombat(t,attacker,defender,attacker.position,false,options(attacker)).putKo);
 }
 return maximum;
}
export function nativeNextCarrierBlockThreat(
 t:TurnState,receivers:readonly Player[],eligible:(attacker:Player)=>boolean,
 options:(attacker:Player)=>NativeCombatOptions
):number{
 return receivers.reduce((maximum,p)=>Math.max(maximum,nativeCarrierBlockThreat(t,p,eligible,options)),0);
}
export type BoardCarrierThreatInputs=Readonly<{
 safeTouchdownAccessible:boolean;
 receivers:readonly Player[];
 eligible:(attacker:Player)=>boolean;
 options:(attacker:Player)=>NativeCombatOptions;
}>;
/** Resolve board-dependent threat metrics while preserving explicit tactical
 * eligibility and receiver selection. Geometric contact alone is not a zone. */
export function assessBoardCarrierThreat(
 t:TurnState,carrier:Player,inputs:BoardCarrierThreatInputs
):NativeCarrierThreat{
 const here=carrier.position;
 const inOpposingTackleZone=here!==null&&t.match.players.some(q=>
  q.side!==carrier.side&&hasNativeTackleZone(q)&&q.position!==null
  &&Math.max(Math.abs(q.position.x-here.x),Math.abs(q.position.y-here.y))===1);
 return {safeTouchdownAccessible:inputs.safeTouchdownAccessible,inOpposingTackleZone,
  blockProbability:nativeCarrierBlockThreat(t,carrier,inputs.eligible,inputs.options),
  nextOpposingCarrierBlockProbability:nativeNextCarrierBlockThreat(t,inputs.receivers,inputs.eligible,inputs.options)};
}
/** Board-backed assessment at an activation boundary. Tactical checks remain
 * explicit; callers may supply a precomputed threat or derive it from the board. */
export type BoardCarrierAssessmentInputs=Readonly<{
 activationCanFail:boolean;lastTeamToPlay:boolean;threat:NativeCarrierThreat|BoardCarrierThreatInputs;
 blizzard?:boolean;checkDiagonal:boolean;
}>;
export function assessBoardCarrier(
 t:TurnState,inputs:BoardCarrierAssessmentInputs,cache=new ReachCache()
):CarrierAssessment|undefined{
 const s=t.match,b=s.ball;
 if(t.activation||b.kind!=="carried")return undefined;
 const p=s.players.find(q=>q.id===b.playerId);
 if(!p?.position||p.side!==s.activeSide||p.used||p.posture!=="standing")return undefined;
 const here=p.position,gfi=p.skills.includes("Sprint")?3:2;
 const index=(q:Position)=>q.y*s.width+q.x;
 const exposure=assessNativeSquareSafety(s,p.side);
 const paths=[...cache.drefsante(s,p.id,{blizzard:inputs.blizzard??false}).bestPaths].sort((a,b)=>a[0]-b[0]);
 const reachable=paths.map(([i])=>exposure.get(i)!);
 const candidates=paths.filter(([i])=>i!==index(here)).map(([i,n])=>buildBoardCarrierCandidate(
 s,p,n.position,{probability:n.probability,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(n)}},
 {movementSafe:Math.abs(1-n.probability)<.001,catchSafe:true},inputs.checkDiagonal,0,gfi,exposure.get(i)!,reachable));
 const current={...buildBoardCarrierCandidate(s,p,here,{probability:1,action:{kind:"move",playerId:p.id,path:[]}},
 {movementSafe:true,catchSafe:true},inputs.checkDiagonal,0,gfi,exposure.get(index(here))!,reachable),
 ...nativeCarrierScoringProjection(s,p,here,false,0,gfi)};
 return {movement:p.ma,activationCanFail:inputs.activationCanFail,lastTeamToPlay:inputs.lastTeamToPlay,
 threat:"blockProbability" in inputs.threat?inputs.threat:assessBoardCarrierThreat(t,p,inputs.threat),candidates,current,touchdown:nativeCarrierTouchdownProposal(t,{blizzard:inputs.blizzard??false},cache)};
}
export type CarrierStageDependencies=Readonly<{
 assess:(t:TurnState,s:NativeDecisionState)=>CarrierAssessment|undefined;
 prepareThrall:(t:TurnState,s:NativeDecisionState,a:MacroAction)=>NativeDecisionState;
 prepareRisk:(t:TurnState,s:NativeDecisionState,clearExceptions:boolean)=>NativeDecisionState;
 throwCarrier:(t:TurnState,s:NativeDecisionState,tdProbability:number|undefined)=>NativeDecisionState;
 lastTurnPass:NativeDecisionStage;
 /** Optional V4 protection arbitration, called only after scoring branches. */
 beforeProgression?:(t:TurnState,s:NativeDecisionState,move:CarrierCandidate)=>NativeDecisionState;
 /** Native explicit minimum from the caller's tactical policy; default uses the D03 contextual gate. */
 minimumTouchdownProbability?:(t:TurnState,s:NativeDecisionState)=>number;
 /** Optional team scoring search, combining carrier and receiver proposals. */
 touchdownProposal?:(t:TurnState,s:NativeDecisionState,carrier:NativeTouchdownProposal|undefined)=>NativeTouchdownProposal|undefined;
 finishTouchdown:(t:TurnState,s:NativeDecisionState,p:NativeTouchdownProposal)=>NativeDecisionState;
}>;
/** Native movePlayerWithBall composition. Dependencies are mandatory:
 * incomplete native helpers must not silently become no-op implementations. */
export function createNativeCarrierStage(d:CarrierStageDependencies):NativeDecisionStage{
 return (t,s)=>{
  if(s.action)return s;
  const a=d.assess(t,s);
  if(!a)return s;
  const stall=selectNativeStallingSquare(t,a.movement,a.activationCanFail,false,a.candidates);
  if(stall){
   const prepared=d.prepareThrall(t,s,stall.action);
   if(prepared.action)return prepared;
   return {...prepared,action:correctNativeCarrierStallingAction(t,stall.action),movingCarrierToSafeScore:true};
  }
  const touchdown=d.touchdownProposal?d.touchdownProposal(t,s,a.touchdown):a.touchdown;
  let state=d.throwCarrier(t,s,touchdown?.probability);
  if(state.action)return state;
  const minimum=d.minimumTouchdownProbability?.(t,state);
  if(minimum!==undefined&&(!Number.isFinite(minimum)||minimum<0||minimum>1))throw new Error("invalid tactical touchdown minimum");
  const accepts=touchdown&&(minimum===undefined||t.match.turns[t.match.activeSide]===8?acceptsCarrierTouchdown(t,touchdown.probability):touchdown.probability>minimum);
  if(touchdown&&accepts){
   state=d.prepareThrall(t,state,touchdown.action);
   if(state.action)return state;
   if(touchdown.probability<1)state=d.prepareRisk(t,state,true);
   if(state.action)return state;
   return d.finishTouchdown(t,state,touchdown);
  }
  state=d.lastTurnPass(t,state);
  if(state.action)return state;
  const move=selectNativeProgressionSquare(a.candidates,a.current,a.threat,a.lastTeamToPlay,false);
  if(!move)return state;
  state=d.beforeProgression?.(t,state,move)??state;
  if(state.action)return state;
  state=d.prepareThrall(t,state,move.action);
  if(state.action)return state;
  if(!move.safeExecution)state=d.prepareRisk(t,state,false);
  return state.action?state:{...state,action:move.action};
 };
}

export type BoardCarrierStageDependencies=Omit<CarrierStageDependencies,"assess">&Readonly<{
 /** The tactical policy can decline this branch or use current exclusions. */
 boardInputs:(t:TurnState,s:NativeDecisionState)=>BoardCarrierAssessmentInputs|undefined;
}>;
/** Concrete board assessor for the carrier stage. Active continuations and
 * opponent possession are left to their own decision stages. */
export function createBoardCarrierStage(d:BoardCarrierStageDependencies,cache=new ReachCache()):NativeDecisionStage{
 return createNativeCarrierStage({...d,assess:(t,s)=>{
  if(t.activation||s.context.possession!=="own")return undefined;
  const ball=t.match.ball;
  if(ball.kind!=="carried")return undefined;
  const carrier=t.match.players.find(p=>p.id===ball.playerId);
  if(!carrier?.position||carrier.side!==t.match.activeSide||carrier.used||carrier.posture!=="standing")return undefined;
  const inputs=d.boardInputs(t,s);
  return inputs?assessBoardCarrier(t,inputs,cache):undefined;
 }});
}
export type BoardCarrierDispatchDependencies=Omit<NativeDispatchStages,"own">&Readonly<{
 ownBeforeCarrier:readonly NativeDecisionStage[];
 ownAfterCarrier:readonly NativeDecisionStage[];
 carrier:BoardCarrierStageDependencies;
}>;
/** End-to-end dispatch entry point with R5 board-backed carrier selection.
 * The caller orders other possession stages and must implement the remaining
 * preparation, opponent, fallback and final-transformation policies. */
export function createBoardCarrierDispatcher(d:BoardCarrierDispatchDependencies,cache=new ReachCache()):(t:TurnState)=>MacroAction{
 const own=composeNativeDecisionStages([...d.ownBeforeCarrier,createBoardCarrierStage(d.carrier,cache),...d.ownAfterCarrier]);
 return t=>dispatchNativeTactics(t,{...d,own,cleanCache:()=>{cache.clear();d.cleanCache();}});
}
