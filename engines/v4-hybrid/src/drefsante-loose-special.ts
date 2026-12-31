import type {NativeDecisionStage} from "./drefsante-dispatch.js";
import {selectNativeLooseApproach,type NativeLooseApproachOptions} from "./drefsante-loose-approach.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
/** Native continuation after a block: do not open a second activation or
 * reset movement. D07 calls this only when no player holds the ball.
 * Blood Lust is a separate branch, not approximated by a normal move. */
export function createNativeLooseContinuationStage(options:NativeLooseApproachOptions={},cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action||!t.activation||t.match.ball.kind!=="loose")return s;
  const a=t.activation,p=t.match.players.find(p=>p.id===a.playerId);
  if(!p?.position||p.used||p.posture!=="standing"||p.side!==t.match.activeSide)return s;
  if(!a.blockSpent||a.kind!=="blitz"||p.skills.some(k=>k.replace(/ /g,"").toLowerCase()==="ballandchain")||t.match.turns.every(n=>n===8))return s;
  const c=selectNativeLooseApproach(t,s,.99,options,cache,[p]);
  if(!c)return s;
  return {...s,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(c.node)},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
 };
}
/** Explicit native end-turn only after every prior branch has been invoked. */
export const nativeLooseEndTurn:NativeDecisionStage=(_t,s)=>s.action?s:{...s,action:{kind:"endTurn"}};
