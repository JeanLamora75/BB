import type {TurnState} from "./activation.js";
import {prepareMove,type MoveCheck} from "./move-checks.js";
import {projectMoveChecks,type ProjectedMoveState} from "./move-resolution.js";
import type {Position} from "./state.js";
export type PathProjectionOptions={
 blizzard?:boolean;
 useTeam:(check:MoveCheck,state:ProjectedMoveState)=>boolean;
};
/** Conditional ordinary path success, separate from native Reach ranking.
 * Stops at loose ball or touchdown; no physical failure branches or pickup
 * weather modifiers here. Use full movement projection for those transitions.
 */
export function projectReachPath(t:TurnState,path:readonly Position[],initial:ProjectedMoveState,options:PathProjectionOptions){
 const activation=t.activation;
 if(!activation)throw new Error("active movement required");
 let current=t;
 const checks:MoveCheck[]=[];
 for(let i=0;i<path.length;i++){
  const destination=path[i]!;
  const step=prepareMove(current,destination,options.blizzard);
  checks.push(...step);
  const ball=current.match.ball;
  const terminal=step.some(c=>c.kind==="pickup")||
   (ball.kind==="carried"&&ball.playerId===activation.playerId&&destination.x===(current.match.activeSide===0?current.match.width-1:0));
  if(terminal&&i+1<path.length)throw new Error("path extends beyond terminal square");
  current={...current,activation:{...current.activation!,movementSpent:current.activation!.movementSpent+1},
   match:{...current.match,players:current.match.players.map(p=>p.id===activation.playerId?{...p,position:{...destination}}:p)}};
 }
 const branches=projectMoveChecks(checks,initial,options.useTeam);
 return {checks,branches,successProbability:branches.reduce((sum,b)=>sum+(b.failure===null?b.probability:0),0)};
}

import {reconstructReachPath,type ReachNode} from "./reach.js";
/** Preserve native selection and probability; attach an independent
 * ordinary-check projection to a selected node from the current snapshot.
 */
export function evaluateSelectedReachPath(t:TurnState,node:ReachNode,initial:ProjectedMoveState,options:PathProjectionOptions){
 const actor=t.match.players.find(p=>p.id===t.activation?.playerId);
 let root=node;
 while(root.previous)root=root.previous;
 if(!actor?.position||actor.position.x!==root.position.x||actor.position.y!==root.position.y)
  throw new Error("Reach origin does not match active player");
 const path=reconstructReachPath(node);
 const projection=projectReachPath(t,path,initial,options);
 return {node,path,nativeProbability:node.probability,projectedProbability:projection.successProbability,projection};
}
