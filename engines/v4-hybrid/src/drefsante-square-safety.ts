import {nativeMinMovement} from "./drefsante-distance.js";
import {distance} from "./move-checks.js";
import type {MatchState,Player,Position,Side} from "./state.js";

export type NativeSquareSecurity="SAFE"|"CAN_BE_REACH_WITH_2_GO_FOR_IT"|"CAN_BE_REACH_WITH_1_GO_FOR_IT"|"CAN_BE_REACH"|"IS_IN_CONTACT";
export type NativeSquareSafety=Readonly<{
 square:Position;distanceFromTouchdown:number;contact:readonly string[];
 reach:readonly string[];reachOneGfi:readonly string[];reachTwoGfi:readonly string[];
 security:NativeSquareSecurity;
}>;
/** Native counters are independent of whether the team already acted.
 * The default fresh native Player has two GFI, including with Sprint; a proxy
 * with non-fresh counters must pass the actual values. */
export type NativeMobility=Readonly<{movementSpent:number;remainingGfi:number}>;
function budget(p:Player,override?:NativeMobility):number{
 if(p.posture==="stunned")return 0;
 const prone=p.posture==="prone"&&!p.skills.includes("Jump Up")&&!p.skills.includes("JumpUp")?3:0;
 const spent=override?.movementSpent??0,gfi=override?.remainingGfi??2;
 if(!Number.isInteger(spent)||spent<0||!Number.isInteger(gfi)||gfi<0)throw new Error("invalid native mobility");
 return p.ma-spent+gfi-prone;
}
/** D09 UtilitiesAI.assessSquaresSafety 45–127 and SquareSafety.getSecurity.
 * This is ONLY native geometric exposure. The contact list includes prone,
 * stunned and distracted opponents; it is not a tackle-zone list. Reach
 * lists are cumulative and do not claim a legal path or a possible blitz.
 * Lists are returned in V4 roster order (membership is the native contract).
 */
export function assessNativeSquareSafety(s:MatchState,side:Side,mobility:ReadonlyMap<string,NativeMobility>=new Map()):ReadonlyMap<number,NativeSquareSafety>{
 const index=(p:Position)=>p.y*s.width+p.x,opponents=s.players.filter(p=>p.side!==side&&p.position!==null);
 const occupied=new Set(s.players.flatMap(p=>p.position?[index(p.position)]:[]));
 const b=s.ball,ball=b.kind==="loose"?b.position:b.kind==="carried"?s.players.find(p=>p.id===b.playerId)?.position??undefined:undefined;
 const ranges=opponents.map(p=>({p,range:budget(p,mobility.get(p.id))}));
 const result=new Map<number,NativeSquareSafety>();
 for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){
  const square={x,y},contact:string[]=[],reach:string[]=[],reachOneGfi:string[]=[],reachTwoGfi:string[]=[];
  for(const {p,range} of ranges){
   const d=nativeMinMovement(p.position!,square,q=>occupied.has(index(q)),true,ball);
   if(distance(p.position!,square)===1)contact.push(p.id);
   if(d<=range-2)reach.push(p.id);
   if(d<=range-1)reachOneGfi.push(p.id);
   if(d<=range)reachTwoGfi.push(p.id);
  }
  const security:NativeSquareSecurity=contact.length?"IS_IN_CONTACT":reach.length?"CAN_BE_REACH":reachOneGfi.length?"CAN_BE_REACH_WITH_1_GO_FOR_IT":reachTwoGfi.length?"CAN_BE_REACH_WITH_2_GO_FOR_IT":"SAFE";
  result.set(index(square),{square,distanceFromTouchdown:side===0?s.width-1-x:x,contact,reach,reachOneGfi,reachTwoGfi,security});
 }
 return result;
}
