import type {TurnState} from "./activation.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import {nativeReserveSpecificPlayers} from "./drefsante-loose-ball.js";
import type {Player} from "./state.js";

/** Defensive stages operate on the same exception context. The caller must
 * supply the specialized branches, rather than silently treating them as no-ops. */
export type NativeDefenseStages=Readonly<{
 continueMovedPlayer:NativeDecisionStage;
 removeSpecificPlayers?:NativeDecisionStage;
 carrierCombat:(t:TurnState,s:NativeDecisionState,carrier:Player,assist:number,survival:number)=>NativeDecisionState;
 pressure:(t:TurnState,s:NativeDecisionState,threshold:number,marks:number)=>NativeDecisionState;
 neighbourCombat:(t:TurnState,s:NativeDecisionState,assist:number,survival:number)=>NativeDecisionState;
 markReceiver:(t:TurnState,s:NativeDecisionState,threshold:number)=>NativeDecisionState;
 bomb:NativeDecisionStage;
 lastTeamToPlay:(t:TurnState)=>boolean;
 canReachTouchdown:(t:TurnState,carrier:Player)=>boolean;
 carrierTackleZones:(t:TurnState,carrier:Player)=>number;
 carrierInBorder:(t:TurnState,carrier:Player)=>boolean;
 throwPlayer:(t:TurnState,s:NativeDecisionState,carrier:Player,safe:boolean)=>NativeDecisionState;
 blockOnly:(t:TurnState,s:NativeDecisionState,first:number,second:number)=>NativeDecisionState;
 safeReceiver:(t:TurnState,s:NativeDecisionState,threshold:number)=>NativeDecisionState;
 ordinaryCombat:(t:TurnState,s:NativeDecisionState,first:number,second:number)=>NativeDecisionState;
 improvePosition:(t:TurnState,s:NativeDecisionState,threshold:number)=>NativeDecisionState;
 stabBlitz:NativeDecisionStage;
}>;
function opposingCarrier(t:TurnState):Player|undefined{
 const ball=t.match.ball;
 if(ball.kind!=="carried")return undefined;
 return t.match.players.find(p=>p.id===ball.playerId&&p.side!==t.match.activeSide&&p.position);
}
const next=(s:NativeDecisionState,stage:(s:NativeDecisionState)=>NativeDecisionState)=>s.action?s:stage(s);

/** An imminent score is handled only when the opponent still has a turn.
 * Branch selection depends on the current zones, not a projected pressure move. */
export function createNativeUrgentDefenseStage(d:NativeDefenseStages):NativeDecisionStage{
 return (t,input)=>{
  if(input.action||d.lastTeamToPlay(t))return input;
  const carrier=opposingCarrier(t);
  if(!carrier||!d.canReachTouchdown(t,carrier))return input;
  let s=d.pressure(t,input,.6,1);
  if(s.action)return s;
  const marks=d.carrierTackleZones(t,carrier);
  if(marks>0){
   s=d.carrierCombat(t,s,carrier,.88,.4);
   if(marks<2&&!d.carrierInBorder(t,carrier))s=next(s,x=>d.throwPlayer(t,x,carrier,true));
  }else{
   s=d.throwPlayer(t,s,carrier,true);
   s=next(s,x=>d.carrierCombat(t,x,carrier,.88,.3));
   s=next(s,x=>d.pressure(t,x,.3,1));
   s=next(s,x=>d.neighbourCombat(t,x,.88,.3));
   s=next(s,x=>d.throwPlayer(t,x,carrier,false));
  }
  return s;
 };
}

/** The opponent entry also runs continuation and specialized exclusions with
 * own or loose possession. Only then is the actual opposing carrier tested. */
export function createNativeOpponentBallStage(d:NativeDefenseStages):NativeDecisionStage{
 const urgent=createNativeUrgentDefenseStage(d);
 return (t,input)=>{
  if(input.action)return input;
  let s=d.continueMovedPlayer(t,input);
  // The native roster reservation follows continuation even if it selected an action.
  s=(d.removeSpecificPlayers??nativeReserveSpecificPlayers)(t,s);
  const carrier=opposingCarrier(t);
  if(!carrier||s.action)return s;
  s=d.carrierCombat(t,s,carrier,.88,.8);
  s=next(s,x=>d.pressure(t,x,.99,1));
  s=next(s,x=>d.neighbourCombat(t,x,.88,.88));
  s=next(s,x=>d.carrierCombat(t,x,carrier,.88,.65));
  const marked=d.carrierTackleZones(t,carrier)>0;
  if(marked)s=next(s,x=>d.markReceiver(t,x,.95));
  s=next(s,x=>d.bomb(t,x));
  s=next(s,x=>d.pressure(t,x,.99,4));
  if(!marked)s=next(s,x=>d.markReceiver(t,x,.95));
  s=next(s,x=>urgent(t,x));
  s=next(s,x=>d.blockOnly(t,x,.88,.88));
  s=next(s,x=>d.carrierCombat(t,x,carrier,.88,.5));
  s=next(s,x=>d.safeReceiver(t,x,.99));
  s=next(s,x=>d.ordinaryCombat(t,x,.88,.88));
  s=next(s,x=>d.pressure(t,x,.8,1));
  s=next(s,x=>d.improvePosition(t,x,.88));
  s=next(s,x=>d.stabBlitz(t,x));
  return next(s,x=>d.ordinaryCombat(t,x,.5,.88));
 };
}
