import {canUseTeamReroll,type TurnState} from "./activation.js";
import {ordinaryReroll} from "./reactions.js";
type Context=Parameters<typeof ordinaryReroll>[0];
export type OrdinaryRerollFacts=Omit<Context,"stock"|"turn">;
// Tactical predicates are supplied by the caller; never substitute distance
// or a guessed Reach result for the reference nextBall predicate.
export function wantsOrdinaryTeamReroll(t:TurnState,facts:OrdinaryRerollFacts):boolean{
 if(!canUseTeamReroll(t))return false;
 const side=t.match.activeSide;
 return ordinaryReroll({...facts,stock:t.match.rerolls[side],turn:t.match.turns[side]});
}
// This is a decision only. The existing check resolver owns skill priority,
// actual retry and resource consumption; projection must use the same policy.
