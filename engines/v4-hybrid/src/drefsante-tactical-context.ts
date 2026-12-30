import type {TurnState,Activation} from "./activation.js";
export type TacticalPossession="own"|"opponent"|"loose"|"offPitch";
export type TacticalContext=Readonly<{possession:TacticalPossession;continuation:Activation|null}>;
/** D01 context for the Drefsante dispatcher. No tactical ranking or fallback here. */
export function tacticalContext(t:TurnState):TacticalContext{
 const ball=t.match.ball;
 let possession:TacticalPossession;
 if(ball.kind==="carried"){
  const id=ball.playerId;
  const carrier=t.match.players.find(p=>p.id===id);
  if(!carrier?.position||carrier.posture!=="standing")throw new Error("invalid tactical carrier");
  possession=carrier.side===t.match.activeSide?"own":"opponent";
 }else possession=ball.kind;
 return {possession,continuation:t.activation};
}

/** D03 movePlayerWithBall 3670–3903: audited touchdown branch only.
 * Other touchdown branches, progression and threat adjustments are separate.
 */
export function touchdownThreshold(turn:number,rerollUsable:boolean):number{
 if(!Number.isSafeInteger(turn)||turn<1||turn>8)throw new Error("invalid tactical turn");
 return turn>=8?0.01:rerollUsable?0.50:0.60;
}
export function acceptsCarrierTouchdown(t:TurnState,probability:number):boolean{
 if(!Number.isFinite(probability)||probability<0||probability>1)throw new Error("invalid touchdown probability");
 const side=t.match.activeSide;
 return probability>touchdownThreshold(t.match.turns[side],t.resources.teamReroll===true&&t.match.rerolls[side]>0);
}

/** D03 baseline only; threat adjustment is not yet ported. */
export function carrierProgressionBaseline(safeTouchdownAccessible:boolean):number{
 return safeTouchdownAccessible?0.99:0.69;
}
/** D04 necessary conditions, not sufficient to choose stalling.
 * Caller must establish native activation safety, scoring distance and neighbourhood.
 */
export function canConsiderCarrierStalling(t:TurnState,activationCanFail:boolean):boolean{
 const side=t.match.activeSide;
 return t.match.turns[side]<8&&!activationCanFail&&t.match.score[side]>=t.match.score[side===0?1:0];
}

function assertProbability(p:number):void{
 if(!Number.isFinite(p)||p<0||p>1)throw new Error("invalid tactical probability");
}
/** D22 isSafe: execution safety, not opponent exposure. */
export function isSafeExecution(pathProbability:number,ballProbability:number):boolean{
 assertProbability(pathProbability);assertProbability(ballProbability);
 return Math.abs(1-pathProbability)<0.001&&ballProbability>=0.99;
}
/** D12 matchAssisterAndSquare: strict native support path gate. */
export function acceptsSupportPath(probability:number):boolean{
 assertProbability(probability);
 return probability>0.95;
}
/** D12 final ordinary combat branch; PutKo is the native internal metric, not KO probability. */
export function combatInterest(turnSurvival:number,putKo:number):number{
 assertProbability(turnSurvival);assertProbability(putKo);
 return turnSurvival===1?999:putKo/(1-turnSurvival);
}
export function acceptsOrdinaryCombat(turnSurvival:number,putKo:number):boolean{
 return combatInterest(turnSurvival,putKo)>=1;
}

export type CombatMetrics=Readonly<{turnSurvival:number;putKo:number}>;
/** SquareBlockProbability 96–101,130,144: conditional block metrics
 * weighted by approach success; ordinary stationary block uses path=1.
 */
export function combatMetrics(turnoverRisk:number,putKo:number,pathProbability=1):CombatMetrics{
 assertProbability(turnoverRisk);assertProbability(putKo);assertProbability(pathProbability);
 return {turnSurvival:(1-turnoverRisk)*pathProbability,putKo:putKo*pathProbability};
}
/** D11 primary comparison only. Zero delegates to the remaining native tie-breaks. */
export function compareCombatPrimary(a:CombatMetrics,b:CombatMetrics):number{
 for(const key of ["turnSurvival","putKo"] as const){
  assertProbability(a[key]);assertProbability(b[key]);
  const difference=b[key]-a[key];
  if(Math.abs(difference)>0.00001)return Math.sign(difference);
 }
 return 0;
}

export type OrdinaryCombatCandidate=Readonly<{playerId:string;targetId:string;kind:"block"|"blitz";metrics:CombatMetrics}>;
/** Return the admissible primary leaders, not an arbitrary winner.
 * Native secondary tie-breaks and preparatory actions remain separate.
 * Caller supplies legal, role-filtered ordinary candidates.
 */
export function ordinaryCombatLeaders(candidates:readonly OrdinaryCombatCandidate[]):readonly OrdinaryCombatCandidate[]{
 const eligible=candidates.filter(c=>acceptsOrdinaryCombat(c.metrics.turnSurvival,c.metrics.putKo));
 if(!eligible.length)return [];
 // Pairwise tolerance is not transitive: retain candidates not beaten by another.
 return eligible.filter(c=>!eligible.some(other=>other!==c&&compareCombatPrimary(other.metrics,c.metrics)<0));
}
