import {canUseTeamReroll,type TurnState} from "./activation.js";
import {ordinaryReroll} from "./reactions.js";
import type {MatchState,Player} from "./state.js";
type Context=Parameters<typeof ordinaryReroll>[0];
export type OrdinaryRerollFacts=Omit<Context,"stock"|"turn">;
// DialogAI calls getBallLocation/isNextBall; the latter is exact adjacent
// square geometry, not a Reach estimate.
export function ordinaryRerollFacts(s:MatchState,p:Player,context:OrdinaryRerollFacts["context"]="ordinary"):OrdinaryRerollFacts{
 const b=s.ball.kind==="loose"?s.ball.position:s.ball.kind==="carried"?s.players.find(q=>q.id===(s.ball.kind==="carried"?s.ball.playerId:""))?.position:undefined;
 const distance=b&&p.position?Math.max(Math.abs(b.x-p.position.x),Math.abs(b.y-p.position.y)):Infinity;
 return {onBall:distance===0,nextBall:distance===1,context,throwTeamMate:p.skills.includes("ThrowTeamMate")};
}
export function wantsOrdinaryTeamReroll(t:TurnState,facts:OrdinaryRerollFacts):boolean{
 if(!canUseTeamReroll(t))return false;
 const side=t.match.activeSide;
 return ordinaryReroll({...facts,stock:t.match.rerolls[side],turn:t.match.turns[side]});
}
// This is a decision only. The existing check resolver owns skill priority,
// actual retry and resource consumption; projection must use the same policy.
