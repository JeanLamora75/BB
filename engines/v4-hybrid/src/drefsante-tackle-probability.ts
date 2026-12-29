export type NativeTackleOpponent=Readonly<{strength:number;skills:readonly string[];adjacentToDestination:boolean}>;
export function assessNativeTackleOrLeap(actor:{ag:number;st:number;skills:readonly string[]},sourceZones:number,destinationZones:number,opponents:readonly NativeTackleOpponent[],leap:boolean,breakTackleUsed:boolean){
 if(!sourceZones&&!leap)return {dodgeOrLeap:1,avoidTentacles:1,canUseSkillReroll:false};
 const has=(skill:string)=>actor.skills.includes(skill);
 const zones=has("Stunty")&&!has("Secret Weapon")?0:destinationZones;
 let agility=leap?actor.ag+(has("Very Long Legs")?1:0):
 (!breakTackleUsed&&actor.st>actor.ag&&has("Break Tackle")?actor.st:actor.ag)-zones+1+(has("Two Heads")||has("Titchy")?1:0);
 let tackle=false,tentacles:number|undefined;
 for(const opponent of opponents){
  if(!leap&&opponent.skills.includes("Tackle"))tackle=true;
  if(opponent.adjacentToDestination)continue;
  if(!leap&&opponent.skills.includes("Prehensile Tail"))agility--;
  if(opponent.skills.includes("Tentacles"))tentacles=Math.max(tentacles??0,opponent.strength);
 }
 const table=[35,33,30,26,21,15,10,6,3,1];
 const delta=tentacles===undefined?-4:tentacles-actor.st;
 const avoidTentacles=delta< -3?1:delta>6?0:table[delta+3]!/36;
 return {dodgeOrLeap:Math.max(1,Math.min(5,agility))/6,avoidTentacles,canUseSkillReroll:!tackle&&!leap};
}
