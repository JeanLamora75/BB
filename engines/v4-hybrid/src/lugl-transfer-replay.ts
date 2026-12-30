import {canUseTeamReroll,consumeTeamReroll,finishActivation,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {agilityTarget,probability} from "./dice.js";
import {tackleZones} from "./move-checks.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import {enumerateLugl,type SelectiveDraw} from "./lugl-enumeration.js";
export function replayLuglHandoff(t:TurnState,targetId:string,draw:SelectiveDraw,rain=false){
 const a=t.activation,p=t.match.players.find(p=>p.id===a?.playerId),r=t.match.players.find(p=>p.id===targetId);
 if(a?.kind!=="handoff"||!p?.position||!r?.position||p.posture!=="standing"||r.posture!=="standing"||p.side!==r.side||p.side!==t.match.activeSide||Math.max(Math.abs(p.position.x-r.position.x),Math.abs(p.position.y-r.position.y))!==1||t.match.ball.kind!=="carried"||t.match.ball.playerId!==p.id)throw new Error("invalid handoff");
 const chance=Math.fround(probability({target:agilityTarget(r.ag),modifier:1-tackleZones(t.match,r.side,r.position)-(rain?1:0)}));
 const roll=()=>draw([Math.fround(1-chance),chance])===1;
 let success=roll(),turn=t;
 if(!success){
  if(r.skills.includes("Catch"))success=roll();
  else if(canUseTeamReroll(turn)){turn=consumeTeamReroll(turn);success=roll();}
 }
 const ball=success?{kind:"carried" as const,playerId:r.id}:replayLuglBallArrival(turn.match,r.position,draw,rain,"bounce");
 const boundary=resolveActionBoundary(finishActivation({...turn,match:{...turn.match,ball}}),!success);
 return {turn:boundary.turn,boundary,success};
}
export function projectLuglHandoff(t:TurnState,targetId:string,rain=false,epsilon=0.01,maxOut=512){
 return enumerateLugl(draw=>replayLuglHandoff(t,targetId,draw,rain),epsilon,maxOut);
}

// BB2016 exec_pass: categorical f32 accumulation in face order.
// PA is the native passing target, band is the native range index.
export function luglPassDistribution(pa:number,band:number,tz:number){
 if(!Number.isInteger(pa)||pa<2||pa>6||!Number.isInteger(band)||band<0||band>3||!Number.isInteger(tz)||tz<0)throw new Error("invalid pass parameters");
 const pr=[0,0,0],unit=Math.fround(1/6);
 for(let r=1;r<=6;r++){
  const k=r===6?2:r===1||r+1-band-tz<=1?0:r-band-tz>=pa?2:1;
  pr[k]=Math.fround(pr[k]!+unit);
 }
 return pr;
}
export function replayLuglPassRoll(t:TurnState,pa:number,band:number,tz:number,draw:SelectiveDraw){
 const a=t.activation,p=t.match.players.find(p=>p.id===a?.playerId);
 if(a?.kind!=="pass"||!p||t.match.ball.kind!=="carried"||t.match.ball.playerId!==p.id)throw new Error("invalid pass activation");
 const pr=luglPassDistribution(pa,band,tz);
 let result=draw(pr),turn=t;
 if(result<2){
  if(p.skills.includes("Pass"))result=draw(pr);
  else if(canUseTeamReroll(turn)){turn=consumeTeamReroll(turn);result=draw(pr);}
 }
 return {turn,result:(["fumble","inaccurate","accurate"] as const)[result]!};
}

import {replayLuglPath,type PathStep} from "./lugl-path-replay.js";
import type {LuglMoveOptions} from "./movement.js";
import type {ProjectedMoveState} from "./move-resolution.js";
type TransferSkills=Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">;
// Post-interception pass resolution. Interception selection must precede this entry point.
export function replayLuglUninterceptedPass(t:TurnState,targetId:string,pa:number,band:number,draw:SelectiveDraw,rain=false,sunny=false){
 const p=t.match.players.find(p=>p.id===t.activation?.playerId),r=t.match.players.find(p=>p.id===targetId);
 if(!p?.position||!r?.position||p.side!==r.side||p.id===r.id||p.posture!=="standing"||r.posture!=="standing")throw new Error("invalid pass actors");
 const roll=replayLuglPassRoll(t,pa,band,tackleZones(t.match,p.side,p.position)+Number(sunny),draw);
 const match={...roll.turn.match,ball:{kind:"loose" as const,position:p.position}};
 let at=r.position;
 if(roll.result==="inaccurate"){
  const dirs=luglDirs;
  for(let i=0;i<3;i++){const d=dirs[draw(Array(8).fill(0.125))]!;at={x:at.x+d.x,y:at.y+d.y};}
 }
 const ball=roll.result==="fumble"?replayLuglBallArrival(match,p.position,draw,rain,"bounce"):replayLuglBallArrival(match,at,draw,rain,"arrive",Number(roll.result==="accurate"));
 const success=ball.kind==="carried"&&match.players.some(q=>q.id===ball.playerId&&q.side===p.side);
 const boundary=resolveActionBoundary(finishActivation({...roll.turn,match:{...match,ball}}),!success);
 return {turn:boundary.turn,boundary,result:roll.result,success};
}
export function projectLuglMobileHandoff(t:TurnState,path:readonly PathStep[],targetId:string,skills:TransferSkills,options:LuglMoveOptions,epsilon=0.01,maxOut=512){
 if(t.activation?.kind!=="handoff")throw new Error("handoff activation required");
 return enumerateLugl(draw=>{
  const approach=replayLuglPath(t,path,skills,options,draw);
  if(!approach.turn.activation||approach.last?.failure)return {approach,transfer:null,turn:approach.turn};
  const transfer=replayLuglHandoff(approach.turn,targetId,draw,options.rain);
  return {approach,transfer,turn:transfer.turn};
 },epsilon,maxOut);
}

import {luglDirs,luglInterceptor} from "./lugl-pass-geometry.js";
export function replayLuglPass(t:TurnState,targetId:string,pa:number,band:number,draw:SelectiveDraw,rain=false,sunny=false){
 const p=t.match.players.find(p=>p.id===t.activation?.playerId),r=t.match.players.find(p=>p.id===targetId);
 if(t.activation?.kind!=="pass"||!p?.position||!r?.position||p.side!==r.side||p.id===r.id||p.posture!=="standing"||r.posture!=="standing"||t.match.ball.kind!=="carried"||t.match.ball.playerId!==p.id)throw new Error("invalid pass");
 const i=luglInterceptor(t.match,p.position,r.position,1-p.side);
 if(i){
  const chance=Math.fround((7-Math.min(6,i.target+Number(rain)))/6);
  if(draw([Math.fround(1-chance),chance])===1){
   const boundary=resolveActionBoundary(finishActivation({...t,match:{...t.match,ball:{kind:"carried",playerId:i.player.id}}}),true);
   return {turn:boundary.turn,boundary,result:"intercepted" as const,success:false};
  }
 }
 return replayLuglUninterceptedPass(t,targetId,pa,band,draw,rain,sunny);
}
export function projectLuglMobilePass(t:TurnState,path:readonly PathStep[],targetId:string,pa:number,band:number,skills:TransferSkills,options:LuglMoveOptions,sunny=false,epsilon=0.01,maxOut=512){
 if(t.activation?.kind!=="pass")throw new Error("pass activation required");
 return enumerateLugl(draw=>{
  const approach=replayLuglPath(t,path,skills,options,draw);
  if(!approach.turn.activation||approach.last?.failure)return {approach,transfer:null,turn:approach.turn};
  const transfer=replayLuglPass(approach.turn,targetId,pa,band,draw,options.rain,sunny);
  return {approach,transfer,turn:transfer.turn};
 },epsilon,maxOut);
}
