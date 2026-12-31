import {stabArmorModifier,foulArmorSkillModifier,foulDirtySpent} from "./drefsante-special-modifiers.js";
import {replayBloodLustFeed} from "./drefsante-bloodlust-physical.js";
import type {TurnState} from "./activation.js";
import {finishActivation,canUseTeamReroll,consumeTeamReroll} from "./activation.js";
import type {MatchState,Player} from "./state.js";
import {distance} from "./move-checks.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {replayLuglInjury} from "./lugl-injury-replay.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import {classifyInjury,type Injury} from "./injury.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import {replayMoveChecks,type ProjectedMoveState} from "./move-resolution.js";
import {rushCheck} from "./dice.js";
import {wantsOrdinaryTeamReroll,type OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import {replayLuglBlockEffect,type FollowDecision} from "./block-transition.js";
import {resolveSpecialCasualty} from "./drefsante-special-injury.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
export const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
export const patch=(s:MatchState,id:string,change:Partial<Player>):MatchState=>({...s,players:s.players.map(p=>p.id===id?{...p,...change}:p)});
export function hurt(s:MatchState,p:Player,injury:Injury,draw:SelectiveDraw,rain=false,bite=false){
 if(injury==="prone")return s;
 const had=s.ball.kind==="carried"&&s.ball.playerId===p.id;
 const casualty=injury==="cas"?resolveSpecialCasualty(s,p,draw,bite):undefined;
 let next=patch(casualty?.match??s,p.id,{posture:injury==="stunned"?"stunned":"prone",...(p.rooted?{rooted:false}:{}),...(injury==="ko"||injury==="cas"?{position:null,availability:casualty?.availability??injury}:{})});
 if(had)next={...next,ball:replayLuglBallArrival(next,p.position!,draw,rain,"bounce")};
 return next;
}
type Skills=Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">;
type StrikeOptions={rain?:boolean;blizzard?:boolean;rushFacts:OrdinaryRerollFacts;follow:FollowDecision};
/** Stab is an armour attempt, not a block die followed by a knock-down.
 * Failed armour leaves the defender standing; successful armour directly
 * applies the injury. No push, follow-up, or Mighty Blow modifier. */
export function replayDrefsanteStab(t:TurnState,targetId:string,initial:Skills,options:StrikeOptions,draw:SelectiveDraw){
 const a=t.activation,p=t.match.players.find(p=>p.id===a?.playerId),b=t.match.players.find(p=>p.id===targetId);
 if(!a||!p?.position||!b?.position||a.blockSpent||!["block","blitz"].includes(a.kind)||!skill(p,"Stab")||p.posture!=="standing"||b.posture!=="standing"||p.side===b.side||distance(p.position,b.position)!==1)throw new Error("illegal Stab");
 let turn=t,skills=initial;
 if(a.kind==="blitz"&&a.movementSpent>=p.ma){
  if(a.movementSpent>=p.ma+(skill(p,"Sprint")?3:2))throw new Error("Stab movement exhausted");
  const rush=replayMoveChecks([{kind:"rush",check:rushCheck(options.blizzard??false)}],{...skills,teamRerolls:t.match.rerolls[t.match.activeSide],teamRerollUsed:!canUseTeamReroll(t)},()=>wantsOrdinaryTeamReroll(t,options.rushFacts),draw);
  if(rush.state.teamRerolls<t.match.rerolls[t.match.activeSide])turn=consumeTeamReroll(t);
  const {dodge,sureFeet,sureHands}=rush.state;skills={dodge,sureFeet,sureHands};
  if(rush.failure){const physical=replayLuglBlockEffect(turn.match,p.id,b.id,{attackerDown:true,defenderDown:false,push:false},draw,options.rain,options.follow);const boundary=resolveActionBoundary({...turn,match:physical.match},true);return {turn:boundary.turn,boundary,skills};}
 }
 let appearanceFails=skill(b,"FoulAppearance")&&draw([1/6,5/6])===0;
 if(appearanceFails){const r=specialRetry(turn,p,draw,options.rushFacts);turn=r.turn;if(r.retry)appearanceFails=draw([1/6,5/6])===0;}
 if(!appearanceFails){const injury=specialInjury(b,Math.max(1,b.av-stabArmorModifier(skill(p,"Stakes"),b.rosterTeam)),draw);turn={...turn,match:hurt(turn.match,b,injury,draw,options.rain)};}
 turn={...turn,activation:{...a,blockSpent:true,movementSpent:a.movementSpent+Number(a.kind==="blitz")}};
 if(a.kind==="block"&&!turn.activation?.bloodLustActive)turn=finishActivation(turn);
 const boundary=resolveActionBoundary(turn,false);return {turn:boundary.turn,boundary,skills};
}
const dicePairs=Array.from({length:36},(_,i)=>({sum:Math.floor(i/6)+i%6+2,doubles:Math.floor(i/6)===i%6}));
const probabilities=Array(36).fill(1/36) as number[];
/** Native ordinary and Chainsaw foul, including ejection and bribes. */
export function replayDrefsanteFoul(t:TurnState,targetId:string,draw:SelectiveDraw,options:{rain?:boolean;facts?:OrdinaryRerollFacts}={}){
 const a=t.activation,p=t.match.players.find(p=>p.id===a?.playerId),b=t.match.players.find(p=>p.id===targetId);
 if(!a||a.kind!=="foul"||!p?.position||!b?.position||p.side===b.side||b.posture==="standing"||p.posture!=="standing"||distance(p.position,b.position)!==1||skill(p,"BallAndChain"))throw new Error("illegal or unsupported foul");
 let turn=t,modifier=0;
 if(skill(p,"Chainsaw")){
  const roll=()=>draw([1/6,5/6])===1;let ok=roll();
  if(!ok){const r=specialRetry(turn,p,draw,options.facts);turn=r.turn;if(r.retry)ok=roll();}
  if(!ok){const match=knock(turn.match,p,specialKnockInjury(p,Math.max(1,p.av-3),draw),draw,options.rain);let failed={...turn,match};if(failed.activation?.bloodLustActive)failed=replayBloodLustFeed(failed,p.id,draw,options.rain,true).turn;const boundary=resolveActionBoundary(failed.activation?finishActivation(failed):failed,true);return {turn:boundary.turn,boundary};}

 }
 for(const q of t.match.players)if(q.id!==p.id&&q.id!==b.id&&hasNativeTackleZone(q)&&distance(q.position!,b.position)===1&&!t.match.players.some(e=>e.side!==q.side&&hasNativeTackleZone(e)&&distance(e.position!,q.position!)===1))modifier+=q.side===p.side?1:-1;
 const armour=dicePairs[draw(probabilities)]!,dirty=skill(p,"DirtyPlayer"),saw=skill(p,"Chainsaw"),skillModifier=foulArmorSkillModifier(saw,dirty,modifier,armour.sum,b.av),usedDirty=foulDirtySpent(saw,dirty,modifier,armour.sum,b.av);
 const broken=armour.sum+modifier+skillModifier>b.av;
 let injuryDouble=false,match=turn.match;
 if(broken){const injury=dicePairs[draw(probabilities)]!;injuryDouble=injury.doubles;match=hurt(match,b,nativeSpecialInjury(b,Math.min(12,injury.sum+Number(dirty&&!usedDirty))),draw,options.rain);}
 let lustTurnover=false;
 if(turn.activation?.bloodLustActive){const fed=replayBloodLustFeed({...turn,match},p.id,draw,options.rain);turn=fed.turn;match=turn.match;lustTurnover=fed.boundary.kind!=="continue";}
 let sent=armour.doubles||injuryDouble;
 while(sent&&match.bribes?.[p.side]){
  const bribes:[number,number]=[...match.bribes];bribes[p.side]--;match={...match,bribes};
  if(draw([1/6,5/6])===1)sent=false;
 }
 // Native checks bribe before Sneaky Git; the latter suppresses injury-only doubles.
 if(sent&&!armour.doubles&&injuryDouble&&skill(p,"SneakyGit"))sent=false;
 if(sent){
  const held=match.ball.kind==="carried"&&match.ball.playerId===p.id;
  match=patch(match,p.id,{position:null,availability:"sentOff"});if(held)match={...match,ball:replayLuglBallArrival(match,p.position,draw,options.rain,"bounce")};
 }
 const closed=turn.activation?finishActivation({...turn,match}):{...turn,match};const boundary=resolveActionBoundary(closed,sent||lustTurnover);return {turn:boundary.turn,boundary};
}

export function knock(s:MatchState,p:Player,injury:Injury,draw:SelectiveDraw,rain=false):MatchState{
 if(injury!=="prone")return hurt(p.side===s.activeSide?patch(s,p.id,{used:true}):s,p,injury,draw,rain);
 const next=patch(s,p.id,{posture:p.posture==="stunned"?"stunned":"prone",...(p.rooted?{rooted:false}:{}),used:p.used||p.side===s.activeSide});
 return s.ball.kind==="carried"&&s.ball.playerId===p.id?{...next,ball:replayLuglBallArrival(next,p.position!,draw,rain,"bounce")}:next;
}
export function specialRerollFacts(s:MatchState,p:Player,context:OrdinaryRerollFacts["context"]="ordinary"):OrdinaryRerollFacts{
 const b=s.ball.kind==="loose"?s.ball.position:s.ball.kind==="carried"?s.players.find(q=>q.id===(s.ball.kind==="carried"?s.ball.playerId:""))?.position:undefined;
 const d=b&&p.position?distance(b,p.position):Infinity;
 return {onBall:d===0,nextBall:d===1,context,throwTeamMate:skill(p,"ThrowTeamMate")};
}
export function specialRetry(t:TurnState,p:Player,draw:SelectiveDraw,facts?:OrdinaryRerollFacts){
 let turn=t;const team=()=>{if(p.side!==turn.match.activeSide||!canUseTeamReroll(turn)||!wantsOrdinaryTeamReroll(turn,specialRerollFacts(turn.match,p,facts?.context)))return false;turn=consumeTeamReroll(turn);return !skill(p,"Loner")||draw([.5,.5])===1;};
 let retry=false;if(skill(p,"Pro")&&!turn.match.players.find(q=>q.id===p.id)?.usedSkills?.includes("Pro")){const used=turn.match.players.find(q=>q.id===p.id)?.usedSkills??[];turn={...turn,match:patch(turn.match,p.id,{usedSkills:[...used,"Pro"]})};retry=draw([.5,.5])===1;if(!retry&&team())retry=draw([.5,.5])===1;}else retry=team();
 return {turn,retry};
}

/** Native injury table's Stunty and Ball & Chain exceptions. */
export function nativeSpecialInjury(p:Player,total:number):Injury{
 total+=p.nigglingInjuries??0;
 const stunty=skill(p,"Stunty"),thick=skill(p,"ThickSkull");
 const stunned=total<=(stunty?6:7)||total===8&&thick;
 if(stunned)return skill(p,"BallAndChain")?"ko":"stunned";
 return total<=(stunty?8:9)?"ko":"cas";
}
export function specialInjury(p:Player,av:number,draw:SelectiveDraw):Injury{
 if(!skill(p,"Stunty")&&!skill(p,"BallAndChain"))return replayLuglInjury(av,skill(p,"ThickSkull"),false,draw,p.nigglingInjuries??0);
 let broken=0;for(let i=2;i<=12;i++)if(i>av)broken+=(6-Math.abs(7-i))/36;
 if(draw([1-broken,broken])===0)return "prone";
 const pr=[0,0,0];for(let i=2;i<=12;i++){const kind=nativeSpecialInjury(p,i);pr[kind==="stunned"?0:kind==="ko"?1:2]!+=(6-Math.abs(7-i))/36;}
 return (["stunned","ko","cas"] as const)[draw(pr)]!;
}

/** Native setKnockDown bypasses armour on a Ball & Chain victim. */
export function specialKnockInjury(p:Player,av:number,draw:SelectiveDraw):Injury{
 if(!skill(p,"BallAndChain"))return specialInjury(p,av,draw);
 const total=draw(Array.from({length:11},(_,i)=>(6-Math.abs(5-i))/36))+2;
 return nativeSpecialInjury(p,total);
}
