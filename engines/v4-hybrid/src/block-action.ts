import {resolveActionBoundary} from "./action-boundary.js";
import {finishActivation,type TurnState} from "./activation.js";
import {blockDice,sampleBlockWithReroll} from "./block.js";
import {applyBlock,type FollowDecision} from "./block-transition.js";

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
  const next:BlockActionTurn={...rolled.turn,match:physical.match,activation:{...a,blockSpent:true,movementSpent:a.movementSpent+Number(a.kind==="blitz")}};
  const attacker=physical.match.players.find(q=>q.id===a.playerId);
  const finished=a.kind==="block"||physical.turnover||attacker?.posture!=="standing"||!attacker.position;
  const turn:BlockActionTurn=finished?{...finishActivation(next),activation:null}:next;
  const boundary=resolveActionBoundary(turn,physical.turnover);
  return {turn:boundary.turn,boundary,seed:physical.seed,turnover:physical.turnover,events:physical.events,rerolled:rolled.rerolled};
}

import {rushCheck} from "./dice.js";
import {resolveMoveChecksDrefsante,type MoveRollState} from "./move-resolution.js";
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
