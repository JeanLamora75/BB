import {replayLuglMoveStep,type LuglMoveOptions} from "./movement.js";
import {enumerateLugl,type SelectiveDraw} from "./lugl-enumeration.js";
import type {TurnState} from "./activation.js";
import type {Position} from "./state.js";
import type {ProjectedMoveState} from "./move-resolution.js";
export type PathStep={destination:Position;leap?:boolean};
type Skills=Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">;
// One replay for the entire path, preserving activation resources.
// Native exec_move attempts pickup only at its final destination.
// A failed check or scoring boundary stops the remaining path.
export function replayLuglPath(t:TurnState,path:readonly PathStep[],initial:Skills,options:LuglMoveOptions,draw:SelectiveDraw){
 let turn=t,skills=initial,completed=0;
 let last:ReturnType<typeof replayLuglMoveStep>|null=null;
 for(const [i,step] of path.entries()){
  if(!turn.activation)break;
  last=replayLuglMoveStep(turn,step.destination,skills,{...options,leap:step.leap??false,nativePathPickup:i===path.length-1?"final":"intermediate"},draw);
  turn=last.turn;
  const {dodge,sureFeet,sureHands}=last.state;
  skills={dodge,sureFeet,sureHands};
  if(last.failure!==null)break;
  completed++;
  if(last.boundary.kind!=="continue")break;
 }
 return {turn,skills,completed,last};
}
export function projectLuglPath(t:TurnState,path:readonly PathStep[],initial:Skills,options:LuglMoveOptions,epsilon=0.01,maxOut=512){
 return enumerateLugl(draw=>replayLuglPath(t,path,initial,options,draw),epsilon,maxOut);
}
