import type {TurnState,Activation} from "./activation.js";
export type TacticalPossession="own"|"opponent"|"loose"|"offPitch";
export type TacticalContext=Readonly<{possession:TacticalPossession;continuation:Activation|null}>;
/** D01 context for the Drefsante dispatcher. No tactical ranking or fallback here. */
export function tacticalContext(t:TurnState):TacticalContext{
 const ball=t.match.ball;
 let possession:TacticalPossession;
 if(ball.kind==="carried"){
  const id=ball.playerId;
  const carrier=t.match.players.find(p=>p.id===id);
  if(!carrier?.position||carrier.posture!=="standing")throw new Error("invalid tactical carrier");
  possession=carrier.side===t.match.activeSide?"own":"opponent";
 }else possession=ball.kind;
 return {possession,continuation:t.activation};
}
