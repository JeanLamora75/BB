import {consumeLeap,type TurnState} from "./activation.js";
import {prepareLeapChecks} from "./leap-checks.js";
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
 return projectReachEdges(t,path.map(destination=>({destination,kind:"move" as const,movementCost:1})),initial,options);
}
export function projectReachEdges(t:TurnState,path:ReturnType<typeof reconstructReachEdges>,initial:ProjectedMoveState,options:PathProjectionOptions){
 const activation=t.activation;
 if(!activation)throw new Error("active movement required");
 let current=t;
 const checks:MoveCheck[]=[];
 for(let i=0;i<path.length;i++){
  const edge=path[i]!,destination=edge.destination;
  const a=current.activation!;
  const actor=current.match.players.find(p=>p.id===a.playerId)!;
  if(edge.movementCost!==(edge.kind==="leap"?2:1))throw new Error("invalid edge cost");
  const step=edge.kind==="leap"?prepareLeapChecks(current.match,actor,actor.position!,destination,a.movementSpent,a.leapUsed??false,options.blizzard).checks:prepareMove(current,destination,options.blizzard);
  const advanced=edge.kind==="leap"?consumeLeap(current):{...current,activation:{...a,movementSpent:a.movementSpent+1}};
  checks.push(...step);
  const ball=current.match.ball;
  const terminal=step.some(c=>c.kind==="pickup")||
   (ball.kind==="carried"&&ball.playerId===activation.playerId&&destination.x===(current.match.activeSide===0?current.match.width-1:0));
  if(terminal&&i+1<path.length)throw new Error("path extends beyond terminal square");
  current={...advanced,
   match:{...current.match,players:current.match.players.map(p=>p.id===activation.playerId?{...p,position:{...destination}}:p)}};
 }
 const branches=projectMoveChecks(checks,initial,options.useTeam);
 return {checks,branches,successProbability:branches.reduce((sum,b)=>sum+(b.failure===null?b.probability:0),0)};
}

import {reconstructReachPath,reconstructReachEdges,type ReachNode} from "./reach.js";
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
 const edges=reconstructReachEdges(node);
 const projection=projectReachEdges(t,edges,initial,options);
 return {node,path,edges,nativeProbability:node.probability,projectedProbability:projection.successProbability,projection};
}
