import type {MatchState,Player,Position} from "./state.js";
import {agilityTarget,probability} from "./dice.js";
import {distance,tackleZones} from "./move-checks.js";
export const transferHas=(p:Player,name:string)=>p.skills.some(skill=>skill.replace(/ /g,"").toLowerCase()===name.toLowerCase());
/** Intrinsic rerolls: a dedicated skill takes precedence; Pro contributes
 * half of a retry when there is no dedicated reroll. */
export function transferRetry(p:number,dedicated:boolean,pro:boolean):number{
 return p+(1-p)*p*(dedicated?1:pro?0.5:0);
}
export function disturbingPresence(s:MatchState,side:number,q:Position):number{
 return s.players.filter(p=>p.side!==side&&p.position&&distance(p.position,q)<=3&&transferHas(p,"DisturbingPresence")).length;
}
export type InterceptionEstimate=Readonly<{survival:number;interceptors:readonly Readonly<{playerId:string;probability:number}>[]}>;
/** Independent pass corridor approximation for tactical interception. Keep
 * separate from LUGL physical interception selection. Candidate distance
 * from the segment is measured in square units. */
export function estimateTacticalInterception(s:MatchState,passer:Player,origin:Position,target:Position,rain=false):InterceptionEstimate{
 const dx=target.x-origin.x,dy=target.y-origin.y,length2=dx*dx+dy*dy;
 if(!length2)return {survival:1,interceptors:[]};
 const out:{playerId:string;probability:number}[]=[];
 for(const p of s.players){
  if(p.side===passer.side||!p.position||p.posture!=="standing"||transferHas(p,"NoHands"))continue;
  const x=p.position.x-origin.x,y=p.position.y-origin.y,dot=x*dx+y*dy,cross=x*dy-y*dx;
  if(dot<=0||dot>=length2||cross*cross>2*length2)continue;
  const zones=transferHas(p,"NervesOfSteel")?0:tackleZones(s,p.side,p.position);
  const modifier=-2-zones-Number(rain)+Number(transferHas(p,"VeryLongLegs"))+Number(transferHas(p,"ExtraArms"))-disturbingPresence(s,p.side,p.position);
  let pInt=transferRetry(probability({target:agilityTarget(p.ag),modifier}),transferHas(p,"Catch"),transferHas(p,"Pro"));
  if(transferHas(passer,"SafeThrow")&&!transferHas(p,"VeryLongLegs"))pInt*=1-probability({target:agilityTarget(passer.ag),modifier:0});
  out.push({playerId:p.id,probability:pInt});
 }
 return {survival:out.reduce((v,p)=>v*(1-p.probability),1),interceptors:out};
}
