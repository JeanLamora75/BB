import type {TurnState} from "./activation.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";
import type {Player,Position} from "./state.js";
import {ReachCache} from "./reach-cache.js";
import {bestNativeTouchdown,nativeCarrierTouchdownProposal,type NativeTouchdownProposal} from "./drefsante-touchdown.js";
import {rankReceiverTransfers} from "./receiver-transfer-arbitration.js";
import {chooseReceiverPass,type ReceiverPassOptions,type ReceiverPassEstimate} from "./receiver-pass.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {distance} from "./move-checks.js";

export type TeamTouchdownProposal=NativeTouchdownProposal&Readonly<{
 acquisitionProbability:number;scoringMovementProbability:number;
}>;
const hands=(p:Player)=>!p.skills.some(s=>s.replace(/ /g,"").toLowerCase()==="nohands");
const goal=(t:TurnState,p:Player,q:Position)=>q.x===(p.side===0?t.match.width-1:0);
function activeCarrier(t:TurnState){
 if(t.activation||t.match.ball.kind!=="carried")return undefined;
 const id=t.match.ball.playerId;
 return t.match.players.find(p=>p.id===id&&p.side===t.match.activeSide&&p.position&&p.posture==="standing"&&!p.used&&!p.distracted);
}
function scoringGeometry(t:TurnState,p:Player,q:Position){
 const team=t.match.players.filter(x=>x.id!==p.id&&x.side===p.side&&x.position&&distance(x.position,q)===1);
 const zones=team.filter(hasNativeTackleZone);
 const other=team.filter(x=>hasNativeTackleZone(x)||goal(t,x,x.position!));
 return {contacts:t.match.players.filter(x=>x.side!==p.side&&x.position&&distance(x.position,q)===1).length,
  friendlyZones:zones.length,friendlyAvailable:zones.filter(x=>!x.used||goal(t,x,x.position!)).length,
  incumbentFriendlyZones:other.length,incumbentFriendlyAvailable:other.filter(x=>!x.used).length};
}
/** Joint score: successful acquisition followed by the receiver's own scoring
 * movement. No fixture target or minimum transfer chance enters this search.
 * Only legal executable first actions are selected; hypothetical self-relays
 * cannot authorize a command. The D03 gate is applied by the carrier stage. */
export function nativeTeamTouchdownProposal(t:TurnState,options:ReceiverPassOptions={},cache=new ReachCache(),direct=nativeCarrierTouchdownProposal(t,options,cache)):TeamTouchdownProposal|undefined{
 const carrier=activeCarrier(t);
 if(!carrier)return undefined;
 const candidates:TeamTouchdownProposal[]=[];
 if(direct&&options.exclusions?.allows(carrier.id,"move")!==false)candidates.push({...direct,acquisitionProbability:1,scoringMovementProbability:direct.probability});
 for(const p of t.match.players){
  if(p.id===carrier.id||p.side!==carrier.side||!p.position||p.posture!=="standing"||p.distracted||!hands(p)||options.exclusions?.allows(p.id,"receive")===false)continue;
  if(p.used&&!goal(t,p,p.position))continue;
  const transfer=rankReceiverTransfers(t,p.id,options,cache)[0];
  if(!transfer)continue;
  const add=(q:Position,move:number)=>{
   if(!goal(t,p,q)||move<=0)return;
   candidates.push({square:q,playerId:p.id,probability:move*transfer.probability,action:transfer.first,
    acquisitionProbability:transfer.probability,scoringMovementProbability:move,...scoringGeometry(t,p,q)});
  };
  if(goal(t,p,p.position))add(p.position,1);
  else if(!p.used)for(const [,node] of [...cache.drefsante(t.match,p.id,{blizzard:options.blizzard??false}).bestPaths].sort((a,b)=>a[0]-b[0]))
   add(node.position,node.probability);
 }
 // Carry the extra scoring fields through the common native comparator.
 return bestNativeTouchdown(candidates) as TeamTouchdownProposal|undefined;
}
/** Native doSimplestPassLastTurn: fallback pass-only search, after the joint
 * TD branch has declined. Only the eighth turn and unused pass resource. */
export function nativeSimplestLastTurnPass(t:TurnState,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverPassEstimate|undefined{
 const carrier=activeCarrier(t);
 if(!carrier||t.match.turns[t.match.activeSide]!==8||!t.resources.pass)return undefined;
 let best:ReceiverPassEstimate|undefined;
 for(const p of t.match.players){
  if(p.id===carrier.id||p.side!==carrier.side||!p.position)continue;
  const pass=chooseReceiverPass(t,p.id,options,cache);
  if(pass&&pass.probability>0&&(!best||pass.probability>best.probability+1e-12))best=pass;
 }
 return best;
}
/** Mark actors of a selected scoring transfer in the decision context.
 * It remains a single action; the reservations do not spend resources. */
export function reserveScoringTransfer(t:TurnState,s:NativeDecisionState,p:NativeTouchdownProposal):NativeDecisionState{
 if(p.action.kind!=="pass"&&p.action.kind!=="handoff")return s;
 const ids=new Set([p.action.playerId,p.action.targetId,p.playerId]);
 for(const player of t.match.players)if(ids.has(player.id))s.exclusions.addException(player,"scoring transfer");
 return s;
}

/** Native pre-risk rise: a safe standing-up activation precedes the risky
 * scoring transfer; it does not reserve or spend the pass/handoff resource. */
export function prepareAutonomousScoringRisk(t:TurnState,s:NativeDecisionState):NativeDecisionState{
 if(s.action)return s;
 const p=t.match.players.find(p=>p.side===t.match.activeSide&&p.position&&p.posture==="prone"&&!p.used&&!p.distracted&&p.ma>=3&&
  !p.skills.some(skill=>["bonehead","reallystupid","wildanimal","bloodlust","take root","takeroot"].includes(skill.replace(/ /g,"").toLowerCase()))&&s.exclusions.allows(p.id,"move"));
 return p?{...s,action:{kind:"move",playerId:p.id,path:[]}}:s;
}
