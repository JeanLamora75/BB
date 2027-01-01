import {beginActivation,finishActivation,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {onPitch,hasNoHands,type Position,type Player,type MatchState} from "./state.js";
import {distance,tackleZones} from "./move-checks.js";
import {agilityTarget,pickupCheck,succeeds} from "./dice.js";
import {nativeTeammateThrowContext} from "./drefsante-defense-throw-probability.js";
import {skill,patch,knock,specialRetry,nativeSpecialInjury} from "./drefsante-special-physical.js";
import {resolveSpecialCasualty} from "./drefsante-special-injury.js";
import {replayDrefsanteActivationTraits} from "./drefsante-activation-traits.js";
import {replayBloodLustFeed,settleDrefsanteBloodLustTurnover} from "./drefsante-bloodlust-physical.js";
import {replayLuglPath} from "./lugl-path-replay.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import type {MacroAction} from "./lugl-actions.js";
import type {MacroProjectionOptions} from "./lugl-macro-projection.js";

type ThrowAction=Extract<MacroAction,{kind:"throwPlayer"}>;
const compass=[{x:0,y:-1},{x:1,y:-1},{x:1,y:0},{x:1,y:1},{x:0,y:1},{x:-1,y:1},{x:-1,y:0},{x:-1,y:-1}] as const;
const compassToLugl=[1,2,4,7,6,5,3,0] as const;
const twoDice=Array.from({length:11},(_,i)=>(6-Math.abs(5-i))/36);
const six=Array(6).fill(1/6) as number[],eight=Array(8).fill(1/8) as number[];
const d6=(draw:SelectiveDraw)=>draw(six)+1;
const sum=(draw:SelectiveDraw)=>draw(twoDice)+2;
const at=(s:MatchState,q:Position)=>s.players.find(p=>p.position&&distance(p.position,q)===0);
const holds=(s:MatchState,id:string)=>s.ball.kind==="carried"&&s.ball.playerId===id;

/** Physical throw of a teammate, separate from the tactical probability. The
 * native pass die only distinguishes fumble from flight; an accurate throw
 * still disperses three times. The final occupied square repeats the bounce
 * after knocking down its occupant, and the thrown player cannot land upright
 * after a collision. */
export function replayDrefsanteThrowPlayer(t:TurnState,action:ThrowAction,options:MacroProjectionOptions,draw:SelectiveDraw){
 let turn=t;
 const actor=()=>turn.match.players.find(p=>p.id===action.playerId)!;
 const ammo=()=>turn.match.players.find(p=>p.id===action.ammoId)!;
 const change=(id:string,v:Partial<Player>)=>{turn={...turn,match:patch(turn.match,id,v)};};
 const ball=(b:MatchState["ball"])=>{turn={...turn,match:{...turn.match,ball:b}};};
 const close=(over=false)=>{const boundary=resolveActionBoundary(turn.activation?finishActivation(turn):turn,over);return {turn:boundary.turn,boundary};};
 const retry=(p:Player)=>{const r=specialRetry(turn,p,draw,options.rushFacts);turn=r.turn;return r.retry;};
 const retryCheck=(p:Player,check:()=>boolean)=>check()||(retry(p)&&check());
 // Ball resolution uses the common V4 subsystem; translate the native D8
 // compass orientation before supplying it to the row-major LUGL directions.
 const ballDraw:SelectiveDraw=pr=>pr.length===8?compassToLugl[draw(eight)]!:draw(pr);
 const bounce=(q:Position,kind:"bounce"|"throwIn"="bounce")=>ball(replayLuglBallArrival(turn.match,q,ballDraw,options.rain,kind));
 const down=(p:Player)=>{
  const injury=skill(p,"BallAndChain")||sum(draw)>p.av?nativeSpecialInjury(p,sum(draw)):"prone";
  turn={...turn,match:knock(turn.match,p,injury,ballDraw,options.rain)};
 };
 const crowd=(last:Position)=>{
  const p=ammo(),had=holds(turn.match,p.id);
  const injury=nativeSpecialInjury({...p,nigglingInjuries:0},sum(draw));
  const casualty=injury==="cas"?resolveSpecialCasualty(turn.match,p,draw):undefined;
  if(casualty)turn={...turn,match:casualty.match};
  change(p.id,{position:null,posture:"prone",rooted:false,availability:casualty?.availability??(injury==="ko"?"ko":"reserve")});
  if(had){ball({kind:"offPitch"});bounce(last,"throwIn");}
  return close(true);
 };
 if(turn.pendingBomb||!turn.resources.pass||!actor()?.position||!ammo()?.position||
    actor().side!==turn.match.activeSide||ammo().side!==actor().side||actor().id===ammo().id||
    actor().used||actor().posture==="stunned"||ammo().posture!=="standing"||!skill(actor(),"ThrowTeamMate")||!skill(ammo(),"RightStuff")||
    !onPitch(turn.match,action.target)||turn.activation&&(turn.activation.playerId!==actor().id||turn.activation.kind!=="move"||turn.activation.blockSpent))
  throw new Error("illegal teammate throw");
 const origin=action.path.at(-1)?.destination??actor().position!;
 if(distance(origin,ammo().position!)!==1||nativeTeammateThrowContext(turn.match,actor(),origin,action.target,options).band==="NONE")
  throw new Error("teammate throw outside range or adjacency");
 turn=turn.activation?turn:beginActivation(turn,actor().id,"move");
 turn={...turn,resources:{...turn.resources,pass:false}};
 const gate=replayDrefsanteActivationTraits(turn,action.path.length>0,draw,options.rushFacts);turn=gate.turn;
 if(!gate.ok||action.path.length&&actor().rooted)return close();
 if(actor().posture==="prone"){
  if(actor().ma<3&&!retryCheck(actor(),()=>d6(draw)>=4))return close();
  change(actor().id,{posture:"standing"});
  turn={...turn,activation:{...turn.activation!,movementSpent:turn.activation!.movementSpent+(skill(actor(),"JumpUp")?0:3)}};
 }
 const p=actor(),approach=replayLuglPath(turn,action.path.map(e=>({destination:e.destination,leap:e.kind==="leap"})),
  {dodge:skill(p,"Dodge"),sureFeet:skill(p,"SureFeet"),sureHands:skill(p,"SureHands")},options,draw);
 turn=approach.turn;
 if(!turn.activation||approach.last?.failure||approach.last&&approach.last.boundary.kind!=="continue")
  return gate.turn.activation?.bloodLustActive?settleDrefsanteBloodLustTurnover(turn,draw,options.rain):{turn,boundary:approach.last?.boundary??null};
 if(turn.activation.bloodLustActive){const f=replayBloodLustFeed(turn,p.id,draw,options.rain);turn=f.turn;if(f.boundary.kind!=="continue")return {turn,boundary:f.boundary};}
 const landing=()=>{
  const q=ammo(),pos=q.position!,had=holds(turn.match,q.id);
  const success=retryCheck(q,()=>succeeds({target:agilityTarget(q.ag),modifier:-tackleZones(turn.match,q.side,pos)},d6(draw)));
  if(!success){down(q);return close(had);}
  const b=turn.match.ball;
  if(!had&&b.kind==="loose"&&distance(b.position,pos)===0){
   const check=pickupCheck(q.ag,tackleZones(turn.match,q.side,pos),-Number(!!options.rain));
   const skillRoll=()=>succeeds(check,d6(draw));
   if(!hasNoHands(q)&&(skillRoll()||(skill(q,"SureHands")?skillRoll():retry(q)&&skillRoll())))ball({kind:"carried",playerId:q.id});
   else{bounce(pos);return close(true);}
  }
  return close();
 };
 if(skill(actor(),"AlwaysHungry")&&!retryCheck(actor(),()=>d6(draw)>1)){
  if(retryCheck(actor(),()=>d6(draw)>1))return landing();
  const q=ammo(),had=holds(turn.match,q.id),pos=q.position!;
  change(q.id,{position:null,posture:"prone",availability:"dead",...(turn.match.recordCasualtyDetails?{casualtyDice:[...(q.casualtyDice??[]),60]}:{})});
  if(had){ball({kind:"offPitch"});bounce(pos);}
  return close(had);
 }
 const context=nativeTeammateThrowContext(turn.match,actor(),actor().position!,action.target,options);
 if(context.band==="NONE")throw new Error("teammate throw range changed");
 const check={target:agilityTarget(actor().ag),modifier:context.modifier};
 const fumble=(die:number)=>die===1||die+context.modifier<=1;
 let die=d6(draw);
 if(fumble(die)&&!succeeds(check,die)&&(skill(actor(),"Pass")||retry(actor())))die=d6(draw);
 if(fumble(die))return landing();
 let pos=action.target,collision=false;
 for(let n=0;;n++){
  const d=compass[draw(eight)]!,next={x:pos.x+d.x,y:pos.y+d.y};
  if(!onPitch(turn.match,next))return crowd(pos);
  pos=next;
  if(n<2)continue;
  const victim=at(turn.match,pos);
  if(victim){
   collision=true;
   // The native airborne ball shares the collision square. Its occupant
   // is treated as holding the ball when knocked down; the ammo then
   // continues its flight without the ball.
   if(victim.id!==ammo().id&&holds(turn.match,ammo().id))ball({kind:"carried",playerId:victim.id});
   down(victim);continue;
  }
  break;
 }
 change(ammo().id,{position:pos});
 if(collision){const had=holds(turn.match,ammo().id);down(ammo());return close(had);}
 return landing();
}
