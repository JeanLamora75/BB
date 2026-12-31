import {finishActivation,type TurnState} from "./activation.js";
import {detectTouchdown,type Touchdown} from "./scoring.js";
import type {Side} from "./state.js";
export type ActionBoundary =
 | {kind:"continue";turn:TurnState}
 | {kind:"turnEnd";turn:TurnState;nextSide:Side}
 | {kind:"halfEnd"|"matchEnd";turn:TurnState;touchdown?:Touchdown}
 | {kind:"touchdown";turn:TurnState;touchdown:Touchdown;nextSide:Side};
export function resolveActionBoundary(t:TurnState,turnover:boolean):ActionBoundary {
 const touchdown=t.activation?.bloodLustActive?undefined:detectTouchdown(t.match);
 if(!touchdown&&!turnover)return {kind:"continue",turn:t};
 const closed=t.activation?finishActivation(t):t;
 const turn:TurnState={...closed,match:touchdown?.match??closed.match,
   resources:{blitz:false,pass:false,handoff:false,foul:false,teamReroll:false},activation:null};
 // Preserve activation consumption when scoring replaced the match.
 const finalTurn:TurnState={...turn,match:{...turn.match,players:closed.match.players}};
 if(finalTurn.match.turns.every(n=>n===8))
   return {kind:finalTurn.match.half===1?"halfEnd":"matchEnd",turn:finalTurn,...(touchdown?{touchdown}:{})};
 const other:Side=finalTurn.match.activeSide===0?1:0;
 const nextSide=finalTurn.match.turns[other]<8?other:finalTurn.match.activeSide;
 if(touchdown)return {kind:"touchdown",turn:finalTurn,touchdown,nextSide};
 return {kind:"turnEnd",turn:finalTurn,nextSide};
}
// The match scheduler consumes this boundary exactly once, then handles
// kickoff/setup or beginTurn. No implicit new turn or drive is created here.
