import {assertState,type MatchState,type Player,type Side} from "./state.js";

/** BB2016 D68 league effects. Code 1 is the native Blood Lust badly-hurt sentinel. */
export function casualtyEffect(code:number):"badlyHurt"|"miss"|"niggling"|"ma"|"av"|"ag"|"st"|"dead" {
 if(code===1)return "badlyHurt";
 if(!Number.isInteger(code)||code<11||code>68||code%10<1||code%10>8)throw new Error("invalid D68 casualty");
 if(code<40)return "badlyHurt";
 if(code<50)return "miss";
 if(code<=52)return "niggling";
 if(code<=54)return "ma";
 if(code<=56)return "av";
 if(code===57)return "ag";
 if(code===58)return "st";
 return "dead";
}

/** Apply only new, unhealed casualty records. Preserve history for audit.
 * Characteristic reductions are bounded by 1 and two below the original
 * roster characteristic (when provided). */
export function settlePlayerCasualties(p:Player):Player {
 const codes=p.casualtyDice??[],cursor=p.settledCasualties??0;
 if(!Number.isInteger(cursor)||cursor<0||cursor>codes.length)throw new Error("invalid casualty cursor");
 let q=p;
 for(let i=cursor;i<codes.length;i++){
  const code=codes[i]!;
  const effect=casualtyEffect(code);
  if(effect==="badlyHurt"||q.availability==="dead")continue;
  if(effect==="dead"){q={...q,position:null,availability:"dead"};continue;}
  q={...q,position:null,availability:"missNext"};
  if(effect==="niggling")q={...q,nigglingInjuries:(q.nigglingInjuries??0)+1};
  if(effect==="ma"||effect==="av"||effect==="ag"||effect==="st"){
   if((effect==="ag"||effect==="st")&&codes.slice(0,i).includes(code))continue;
   const base=q.rosterCharacteristics??{ma:p.ma,av:p.av,ag:p.ag,st:p.st};
   q={...q,rosterCharacteristics:base,[effect]:Math.max(1,Math.min(q[effect],Math.max(base[effect]-2,q[effect]-1)))};
  }
 }
 return {...q,settledCasualties:codes.length};
}

/** Full-time boundary to a fresh match. Existing missed-match players return;
 * newly injured players miss this match. Dead players remain unavailable. */
export function prepareNextMatch(match:MatchState,receivingSide:Side,initialRerolls:readonly [number,number]):MatchState {
 if(match.half!==2||match.turns.some(t=>t!==8))throw new Error("not at full-time");
 if(!match.recordCasualtyDetails)throw new Error("league casualty recording required");
 const players=match.players.map(p=>{
  const {distracted,boneHeadActive,reallyStupidActive,rooted,bloodLustActive,usedSkills,...rest}=p;
  const reset:Player={...rest,position:null,posture:"standing",used:false,availability:p.availability==="dead"?"dead":"reserve"};
  return settlePlayerCasualties(reset);
 });
 const {igor,apothecaries,bribes,...rest}=match;
 const next:MatchState={...rest,half:1,turns:[0,0],score:[0,0],activeSide:receivingSide,rerolls:[...initialRerolls],players,ball:{kind:"offPitch"}};
 assertState(next);return next;
}
