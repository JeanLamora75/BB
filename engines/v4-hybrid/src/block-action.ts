import {resolveActionBoundary} from "./action-boundary.js";
import {type MatchState} from "./state.js";
import {finishActivation,type TurnState} from "./activation.js";
import {blockDice,sampleBlockWithReroll,blockDistributionWithReroll} from "./block.js";
import {applyBlock,projectBlock,type FollowDecision} from "./block-transition.js";

// Normal movement block entry point; rush-assisted entry point below.
export type BlockActionTurn=TurnState & {activation: (NonNullable<TurnState["activation"]> & {blockSpent?:boolean})|null};
function executeBlockActionCore(t:BlockActionTurn,defenderId:string,seed:number,options:{surf:boolean;follow:FollowDecision;rain?:boolean},rushPaid=false){
  const a=t.activation;
  if(!a||(a.kind!=="block"&&a.kind!=="blitz")||a.blockSpent)throw new Error("block unavailable");
  const p=t.match.players.find(p=>p.id===a.playerId);
  if(!p)throw new Error("unknown attacker");
  if(a.kind==="blitz"&&a.movementSpent>=p.ma&&!rushPaid)throw new Error("blitz block requires rush resolver");
  const rolled=sampleBlockWithReroll(t,a.playerId,defenderId,seed,options.surf);
  const physical=applyBlock(rolled.turn.match,a.playerId,defenderId,rolled.result.effect,rolled.result.seed,options.rain??false,options.follow);
  const boundary=finishBlockBoundary(rolled.turn,physical.match,physical.turnover);
  return {turn:boundary.turn,boundary,seed:physical.seed,turnover:physical.turnover,events:physical.events,rerolled:rolled.rerolled};
}

import {rushCheck} from "./dice.js";
import {resolveMoveChecksDrefsante,projectMoveChecksDrefsante,type ProjectedMoveState,type MoveRollState} from "./move-resolution.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";

type BlockOptions={surf:boolean;follow:FollowDecision;rain?:boolean};
export function executeBlockAction(t:BlockActionTurn,defenderId:string,seed:number,options:BlockOptions){
 return executeBlockActionCore(t,defenderId,seed,options);
}
export function executeBlitzBlockWithRush(t:BlockActionTurn,defenderId:string,
 initial:Omit<MoveRollState,"teamRerolls"|"teamRerollUsed">,
 options:BlockOptions & {blizzard?:boolean;rushFacts:OrdinaryRerollFacts}){
 const a=t.activation;
 if(!a||a.kind!=="blitz"||a.blockSpent)throw new Error("blitz block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 blockDice(t.match,p,d);
 if(a.movementSpent<p.ma)throw new Error("rush not required");
 if(a.movementSpent>=p.ma+(p.skills.includes("Sprint")?3:2))throw new Error("movement exhausted");
 const rush=resolveMoveChecksDrefsante(t,[{kind:"rush",check:rushCheck(options.blizzard??false)}],initial,()=>options.rushFacts);
 if(!rush.failure){
  const block=executeBlockActionCore(rush.turn,defenderId,rush.state.seed,options,true);
  return {...block,rush,blockExecuted:true};
 }
 // A failed rush knocks down only the active player; no block dice are rolled.
 const physical=applyBlock(rush.turn.match,p.id,d.id,{attackerDown:true,defenderDown:false,push:false},rush.state.seed,options.rain??false,options.follow);
 const boundary=resolveActionBoundary({...rush.turn,match:physical.match},true);
 return {turn:boundary.turn,boundary,seed:physical.seed,turnover:true,events:physical.events,rerolled:false,rush,blockExecuted:false};
}

function finishBlockBoundary(t:BlockActionTurn,match:MatchState,turnover:boolean){
 const a=t.activation!;
  const next:BlockActionTurn={...t,match:match,activation:{...a,blockSpent:true,movementSpent:a.movementSpent+Number(a.kind==="blitz")}};
  const attacker=match.players.find(q=>q.id===a.playerId);
  const finished=a.kind==="block"||turnover||attacker?.posture!=="standing"||!attacker.position;
  const turn:BlockActionTurn=finished?{...finishActivation(next),activation:null}:next;
  const boundary=resolveActionBoundary(turn,turnover);
 return boundary;
}
export function projectBlockAction(t:BlockActionTurn,defenderId:string,options:BlockOptions){
 return projectBlockActionCore(t,defenderId,options);
}
function projectBlockActionCore(t:BlockActionTurn,defenderId:string,options:BlockOptions,rushPaid=false){
 const a=t.activation;
 if(!a||(a.kind!=="block"&&a.kind!=="blitz")||a.blockSpent)throw new Error("block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 if(a.kind==="blitz"&&a.movementSpent>=p.ma&&!rushPaid)throw new Error("blitz block requires rush resolver");
 const branches:Array<{turn:TurnState;boundary:ReturnType<typeof finishBlockBoundary>;probability:number;turnover:boolean;rerolled:boolean}>=[];
 let unresolvedProbability=0;
 for(const roll of blockDistributionWithReroll(t,p,d,options.surf)){
  const physical=projectBlock(roll.turn.match,p.id,d.id,roll.effect,options.rain??false,options.follow);
  unresolvedProbability+=roll.probability*physical.unresolvedProbability;
  for(const b of physical.branches){
   const boundary=finishBlockBoundary(roll.turn,b.match,b.turnover);
   branches.push({turn:boundary.turn,boundary,probability:roll.probability*b.probability,turnover:b.turnover,rerolled:roll.rerolled});
  }
 }
 return {branches,unresolvedProbability};
}

export function projectBlitzBlockWithRush(t:BlockActionTurn,defenderId:string,
 initial:Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">,
 options:BlockOptions & {blizzard?:boolean;rushFacts:OrdinaryRerollFacts}){
 const a=t.activation;
 if(!a||a.kind!=="blitz"||a.blockSpent)throw new Error("blitz block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 blockDice(t.match,p,d);
 if(a.movementSpent<p.ma)throw new Error("rush not required");
 if(a.movementSpent>=p.ma+(p.skills.includes("Sprint")?3:2))throw new Error("movement exhausted");
 const branches:Array<{turn:TurnState;boundary:ReturnType<typeof resolveActionBoundary>;probability:number;turnover:boolean;rerolled:boolean;blockExecuted:boolean;rushState:ProjectedMoveState}>=[];
 let unresolvedProbability=0;
 for(const rush of projectMoveChecksDrefsante(t,[{kind:"rush",check:rushCheck(options.blizzard??false)}],initial,()=>options.rushFacts)){
  if(!rush.failure){
   const block=projectBlockActionCore(rush.turn,defenderId,options,true);
   unresolvedProbability+=rush.probability*block.unresolvedProbability;
   for(const b of block.branches)branches.push({...b,probability:rush.probability*b.probability,blockExecuted:true,rushState:rush.state});
  }else{
   const physical=projectBlock(rush.turn.match,p.id,d.id,{attackerDown:true,defenderDown:false,push:false},options.rain??false,options.follow);
   unresolvedProbability+=rush.probability*physical.unresolvedProbability;
   for(const b of physical.branches){
    const boundary=resolveActionBoundary({...rush.turn,match:b.match},true);
    branches.push({turn:boundary.turn,boundary,probability:rush.probability*b.probability,turnover:true,rerolled:false,blockExecuted:false,rushState:rush.state});
   }
  }
 }
 return {branches,unresolvedProbability};
}
