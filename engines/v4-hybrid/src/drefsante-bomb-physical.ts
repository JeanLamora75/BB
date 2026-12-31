import {beginActivation,finishActivation,type TurnState} from "./activation.js";
import {bombPassModifier,bombPassCategory} from "./drefsante-special-modifiers.js";
import {replayDrefsanteActivationTraits} from "./drefsante-activation-traits.js";
import {replayBloodLustFeed} from "./drefsante-bloodlust-physical.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {onPitch,hasNoHands,type Position,type Player,type MatchState} from "./state.js";
import {distance,tackleZones} from "./move-checks.js";
import {agilityTarget,probability} from "./dice.js";
import {luglPassBand} from "./lugl-actions.js";
import {luglDirs} from "./lugl-pass-geometry.js";
import {disturbingPresence} from "./receiver-transfer-skills.js";
import {selectDrefsanteBombInterceptor} from "./drefsante-bomb-interception.js";
import {skill,patch,knock,specialRetry,specialKnockInjury} from "./drefsante-special-physical.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
type Options={rain?:boolean;sunny?:boolean;blizzard?:boolean;rushFacts?:OrdinaryRerollFacts};
const slot=(s:MatchState,q:Position)=>s.players.find(p=>p.position&&distance(p.position,q)===0);
const blastDirs=[{x:-1,y:-1},{x:-1,y:0},{x:-1,y:1},{x:0,y:-1},{x:0,y:1},{x:1,y:-1},{x:1,y:0},{x:1,y:1}] as const;
const zones=(s:MatchState,p:Player)=>skill(p,"NervesOfSteel")?0:tackleZones(s,p.side,p.position!);
const check=(p:Player,modifier:number,draw:SelectiveDraw)=>{const pr=probability({target:agilityTarget(p.ag),modifier});return draw([1-pr,pr])===1;};
/** Native explosion: guaranteed centre, each occupied neighbour on 4+.
 * Turnover requires an upright victim belonging to the active team. */
export function replayDrefsanteBombExplosion(t:TurnState,at:Position,draw:SelectiveDraw,rain=false){
 let match=t.match,turnover=false;
 const hit=(p:Player)=>{if(p.side===match.activeSide&&p.posture==="standing")turnover=true;match=knock(match,p,specialKnockInjury(p,p.av,draw),draw,rain);};
 const centre=slot(match,at);if(centre)hit(centre);
 for(const d of blastDirs){const q={x:at.x+d.x,y:at.y+d.y};if(!onPitch(match,q))continue;const p=slot(match,q);if(p&&draw([.5,.5])===1)hit(p);}
 const boundary=resolveActionBoundary({...t,match,pendingBomb:undefined},turnover);return {turn:boundary.turn,boundary,result:"exploded" as const};
}
export function drefsanteBombPassDistribution(p:Player,modifier:number,hailMary=false){
 const result=[0,0,0];for(let d=1;d<=6;d++){const k=bombPassCategory(p.ag,modifier,d,hailMary);result[k]!+=1/6;}return result;
}
/** Separate pending bomb state; never substitute the match ball or consume a pass action. */
export function replayDrefsanteBomb(t:TurnState,playerId:string,target:Position,draw:SelectiveDraw,options:Options={}){
 const p=t.match.players.find(p=>p.id===playerId),pending=t.pendingBomb;
 if(!p?.position||p.posture!=="standing"||hasNoHands(p)||(pending&&p.distracted)||!onPitch(t.match,target)||distance(p.position,target)===0||
    (pending?pending.holderId!==p.id:!!t.activation||p.side!==t.match.activeSide||p.used||!skill(p,"Bombardier")))throw new Error("illegal bomb action");
 const band=luglPassBand(p.position,target),hailMary=band===undefined&&skill(p,"HailMaryPass")&&!options.blizzard;
 if(!hailMary&&(band===undefined||options.blizzard&&band>1))throw new Error("bomb target outside range");
  let turn:TurnState=t;
 if(!pending){
  const traits=replayDrefsanteActivationTraits(beginActivation(t,p.id,"move"),false,draw,options.rushFacts);turn=traits.turn;
  if(!traits.ok){const boundary=resolveActionBoundary(finishActivation(turn),false);return {turn:boundary.turn,boundary,result:"activationFailed" as const};}
  if(turn.activation?.bloodLustActive){const fed=replayBloodLustFeed(turn,p.id,draw,options.rain);turn=fed.turn;if(fed.boundary.kind!=="continue")return {turn,boundary:fed.boundary,result:"activationFailed" as const};}
  if(turn.activation)turn=finishActivation(turn);
 }
 turn={...turn,pendingBomb:undefined,match:pending?turn.match:patch(turn.match,p.id,{used:true})};
 const originalThrowerId=pending?.originalThrowerId??p.id,catchUsed=new Set(pending?.catchUsed??[]);
 const caught=(q:Player)=>{const next={...turn,pendingBomb:{holderId:q.id,originalThrowerId,catchUsed:[...catchUsed]}};return {turn:next,boundary:{kind:"continue" as const,turn:next},result:"caught" as const};};
 const retry=(q:Player)=>{const r=specialRetry(turn,q,draw,options.rushFacts);turn=r.turn;return r.retry;};
 const modifierFor=(q:Player,accurate:boolean)=>Number(accurate)-zones(turn.match,q)-Number(!!options.rain)+Number(skill(q,"ExtraArms"))+Number(accurate&&skill(q,"DivingCatch"))-disturbingPresence(turn.match,q.side,q.position!);
 if(!hailMary){
  const q=selectDrefsanteBombInterceptor(turn.match,p,p.position,target,options.rain);
  if(q&&!q.distracted){const roll=()=>check(q,modifierFor(q,false)-2+Number(skill(q,"VeryLongLegs")),draw);let intercepted=roll();if(!intercepted&&skill(q,"Catch"))intercepted=roll();if(intercepted&&skill(p,"SafeThrow")&&!skill(q,"VeryLongLegs"))intercepted=!check(p,0,draw);if(intercepted)return caught(q);}
 }
 const mod=bombPassModifier(band??0,zones(turn.match,p),disturbingPresence(turn.match,p.side,p.position),!!options.sunny,skill(p,"Accurate"),skill(p,"StrongArm"),skill(p,"ExtraArms"),skill(p,"Stunty"));
 const pr=drefsanteBombPassDistribution(p,mod,hailMary);let outcome=draw(pr);
 if(outcome!==2&&!hailMary&&(skill(p,"Pass")||retry(p)))outcome=draw(pr);

 if(outcome===0)return replayDrefsanteBombExplosion(turn,p.position,draw,options.rain);
 let at=target;
 if(outcome===1)for(let n=0;n<3;n++){const d=luglDirs[draw(Array(8).fill(1/8))]!;at={x:at.x+d.x,y:at.y+d.y};if(!onPitch(turn.match,at)){const boundary=resolveActionBoundary(turn,false);return {turn:boundary.turn,boundary,result:"out" as const};}}
 const q=slot(turn.match,at);
 if(q&&q.posture==="standing"&&!q.distracted&&!hasNoHands(q)){
  const roll=()=>check(q,modifierFor(q,outcome===2),draw);let success=roll();
  if(!success&&skill(q,"Catch")&&!catchUsed.has(q.id)&&!q.usedSkills?.includes("Catch")){catchUsed.add(q.id);turn={...turn,match:patch(turn.match,q.id,{usedSkills:[...(q.usedSkills??[]),"Catch"]})};success=roll();}
  else if(!success&&outcome===2&&retry(q))success=roll();
  if(success)return caught(q);
 }
 return replayDrefsanteBombExplosion(turn,at,draw,options.rain);
}
