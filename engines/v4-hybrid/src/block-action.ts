import {resolveActionBoundary} from "./action-boundary.js";
import {finishActivation,type TurnState} from "./activation.js";
import {sampleBlockWithReroll} from "./block.js";
import {applyBlock,type FollowDecision} from "./block-transition.js";

// Ordinary blitz blocks within remaining normal movement. Rush-assisted
// blocks require the movement check resolver and are deliberately rejected.
export type BlockActionTurn=TurnState & {activation: (NonNullable<TurnState["activation"]> & {blockSpent?:boolean})|null};
export function executeBlockAction(t:BlockActionTurn,defenderId:string,seed:number,options:{surf:boolean;follow:FollowDecision;rain?:boolean}){
  const a=t.activation;
  if(!a||(a.kind!=="block"&&a.kind!=="blitz")||a.blockSpent)throw new Error("block unavailable");
  const p=t.match.players.find(p=>p.id===a.playerId);
  if(!p)throw new Error("unknown attacker");
  if(a.kind==="blitz"&&a.movementSpent>=p.ma)throw new Error("blitz block requires rush resolver");
  const rolled=sampleBlockWithReroll(t,a.playerId,defenderId,seed,options.surf);
  const physical=applyBlock(rolled.turn.match,a.playerId,defenderId,rolled.result.effect,rolled.result.seed,options.rain??false,options.follow);
  const next:BlockActionTurn={...rolled.turn,match:physical.match,activation:{...a,blockSpent:true,movementSpent:a.movementSpent+Number(a.kind==="blitz")}};
  const attacker=physical.match.players.find(q=>q.id===a.playerId);
  const finished=a.kind==="block"||physical.turnover||attacker?.posture!=="standing"||!attacker.position;
  const turn:BlockActionTurn=finished?{...finishActivation(next),activation:null}:next;
  const boundary=resolveActionBoundary(turn,physical.turnover);
  return {turn:boundary.turn,boundary,seed:physical.seed,turnover:physical.turnover,events:physical.events,rerolled:rolled.rerolled};
}
