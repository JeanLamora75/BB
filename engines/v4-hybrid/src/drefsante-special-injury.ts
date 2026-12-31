import type {MatchState,Player} from "./state.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
/** Drefsante 0.8 casualty table: D6 tens, D8 units; a bite forces badly hurt. */
export function nativeCasualtyDice(draw:SelectiveDraw,bite=false):number {
 const i=draw(Array(48).fill(1/48));return bite?1:(Math.floor(i/8)+1)*10+i%8+1;
}
export function wantsNativeApothecary(p:Player,dice:number,lastTurn:boolean):boolean{
 return !p.mercenary&&!p.journeyman&&!p.starPlayer&&(dice>58||lastTurn&&dice>50&&!(dice===57&&p.ag===1)&&!(dice===58&&p.st===1));
}
export const keepNativeApothecary=(oldDice:number,newDice:number)=>newDice<oldDice;
export function nativeRegeneration(draw:SelectiveDraw):boolean{return draw([.5,.5])===1;}
/** Match-level casualty state. Roll injury severity when an award or a skill
 * can change availability; otherwise retain the existing aggregate casualty. */
export function resolveSpecialCasualty(s:MatchState,p:Player,draw:SelectiveDraw,bite=false):{match:MatchState;availability:"cas"|"reserve"}{
 let match=s;
 const decay=skill(p,"Decay"),regen=skill(p,"Regeneration"),apo=!!s.apothecaries?.[p.side]&&!p.mercenary&&!p.journeyman&&!p.starPlayer;
 if(!s.recordCasualtyDetails&&!decay&&!regen&&!apo)return {match,availability:"cas"};
 let first=nativeCasualtyDice(draw,bite),second=0;
 if(decay)second=nativeCasualtyDice(draw,bite);
 else if(apo&&wantsNativeApothecary(p,first,s.turns[p.side]>=8)){
  const apothecaries:[number,number]=[...s.apothecaries!];apothecaries[p.side]--;match={...match,apothecaries};
  const replacement=nativeCasualtyDice(draw);
  if(keepNativeApothecary(first,replacement))first=replacement<=38?0:replacement;
 }
 if(Math.max(first,second)===0)return {match,availability:"reserve"};
 if(regen){
  let healed=nativeRegeneration(draw);
  while(!healed&&match.igor?.[p.side]&&wantsNativeApothecary(p,first,s.turns[p.side]>=8)){
   const igor:[number,number]=[...match.igor];igor[p.side]--;match={...match,igor};healed=nativeRegeneration(draw);
  }
  if(healed)return {match,availability:"reserve"};
 }
 if(s.recordCasualtyDetails){const codes=[first,second].filter(n=>n>0);match={...match,players:match.players.map(q=>q.id===p.id?{...q,casualtyDice:[...(q.casualtyDice??[]),...codes]}:q)};}
 return {match,availability:"cas"};
}
