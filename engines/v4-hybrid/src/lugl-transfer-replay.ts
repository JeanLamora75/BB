import {canUseTeamReroll,consumeTeamReroll,finishActivation,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {agilityTarget,probability} from "./dice.js";
import {tackleZones} from "./move-checks.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import {enumerateLugl,type SelectiveDraw} from "./lugl-enumeration.js";
export function replayLuglHandoff(t:TurnState,targetId:string,draw:SelectiveDraw,rain=false){
 const a=t.activation,p=t.match.players.find(p=>p.id===a?.playerId),r=t.match.players.find(p=>p.id===targetId);
 if(a?.kind!=="handoff"||!p?.position||!r?.position||p.posture!=="standing"||r.posture!=="standing"||p.side!==r.side||p.side!==t.match.activeSide||Math.max(Math.abs(p.position.x-r.position.x),Math.abs(p.position.y-r.position.y))!==1||t.match.ball.kind!=="carried"||t.match.ball.playerId!==p.id)throw new Error("invalid handoff");
 const chance=Math.fround(probability({target:agilityTarget(r.ag),modifier:-tackleZones(t.match,r.side,r.position)-(rain?1:0)}));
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
