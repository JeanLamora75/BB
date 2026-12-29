// Drefsante 0.8 DialogAI bytecode askForReroll @0–129,
// askRerollForBlock @24–304. Dice selection and surf legality are separate inputs.
export type RerollContext = "ordinary"|"throwTeamMate"|"landing"|"bloodLust";
export function ordinaryReroll(c:{onBall:boolean;nextBall:boolean;context:RerollContext;throwTeamMate:boolean;stock:number;turn:number}):boolean {
 return c.onBall||c.nextBall||(c.context==="throwTeamMate"&&c.throwTeamMate)||c.context==="landing"||c.context==="bloodLust"||c.stock>=8-c.turn;
}
export type BlockFace = "attackerDown"|"bothDown"|"push"|"stumbles"|"defenderDown";
export function blockReroll(c:{face:BlockFace;defenderCarrier:boolean;sameTeam:boolean;surf:boolean;attackerSkills:readonly string[];defenderSkills:readonly string[]}):boolean {
 const a=(s:string)=>c.attackerSkills.includes(s),d=(s:string)=>c.defenderSkills.includes(s),f=c.face;
 if(c.defenderCarrier&&!c.sameTeam)return f==="attackerDown"||(f==="push"&&!c.surf)||(f==="bothDown"&&d("Block")&&!a("Wrestle"))||(f==="stumbles"&&d("Dodge")&&!a("Tackle"));
 if(c.sameTeam)return f==="attackerDown"||(f==="bothDown"&&!a("Block")&&!a("Wrestle")&&!d("Block")&&!d("Wrestle"))||f==="defenderDown"||(f==="stumbles"&&!d("Dodge"))||a("Tackle");
 return f==="attackerDown"||(f==="bothDown"&&!a("Block")&&!a("Wrestle"));
}
// These are preferences, not permission to spend an unavailable reroll.

// DialogAI.getBestPrioritiesAttacker @0–451 and askWhichDice @0–96.
export function blockPriorities(c:{sameTeam:boolean;surf:boolean;attackerSkills:readonly string[];defenderSkills:readonly string[]}):BlockFace[]{
 const a=c.attackerSkills,d=c.defenderSkills,b=a.includes("Block"),db=d.includes("Block"),dodge=d.includes("Dodge")&&!a.includes("Tackle");
 if(c.sameTeam)return ["push",...(dodge?["stumbles" as const]:[]),...(b?["bothDown" as const]:[]),...(!dodge?["stumbles" as const]:[]),"defenderDown","attackerDown",...(!b?["bothDown" as const]:[])];
 const p:BlockFace[]=["defenderDown"];
 if(b){
  if(c.surf)p.push("push");
  if(!db){
   if(c.surf&&!dodge)p.push("stumbles","bothDown");else p.push("bothDown","stumbles");
   if(!c.surf)p.push("push");
  }else{p.push("stumbles");if(!c.surf)p.push("push");p.push("bothDown");}
 }else{if(c.surf&&dodge)p.push("push","stumbles");else p.push("stumbles","push");p.push("bothDown");}
 p.push("attackerDown");return p;
}
export function chooseBlockFace(faces:readonly BlockFace[],c:Parameters<typeof blockPriorities>[0],chooserIsAttackerTeam:boolean):number{
 const p=blockPriorities(c);if(!chooserIsAttackerTeam)p.reverse();
 for(const f of p){const i=faces.indexOf(f);if(i>=0)return i;}
 throw new Error("no valid block die");
}

// DialogAI.askToFollow @0–1132. Context predicates are supplied by the
// autonomous rules/Reach layer; no invented geometric substitutes.
export type FollowContext = {
 bloodLustWithoutEligibleNeighbour:boolean; fromBorder:boolean; toBorder:boolean;
 defenderCarrier:boolean; fromNextBall:boolean; toNextBall:boolean;
 attackerCarrier:boolean; lastTurn:boolean; fromIsNextBall:boolean; pilingOn:boolean;
 fromZones:number; toZones:number; destinationNearBoard:boolean; lastTeamToPlay:boolean;
 teamHasBall:boolean; defenderCanReachBall:boolean; defenderZones:number;
 otherOpponentPreventsMarking:boolean; fromTouchdownArea:boolean;
 sameTeam:boolean; defenderHasZone:boolean; preservesUsefulAssist:boolean;
 blitz:boolean; defenderWillBeProne:boolean; closerPredicate:boolean;
 allDefenderNeighboursFinished:boolean; enemyStrengths:readonly number[];
 attackerStrength:number; defenderStrength:number; enemyHasBlock:boolean;
 enemyHasTackle:boolean; attackerBlock:boolean; attackerDodge:boolean;
};
export function chooseFollow(c:FollowContext):boolean {
 if(c.bloodLustWithoutEligibleNeighbour)return true;
 if(!c.fromBorder&&c.toBorder)return false;
 if(c.fromBorder&&!c.toBorder)return true;
 if(c.defenderCarrier)return true;
 if(c.fromNextBall&&!c.toNextBall)return false;
 if(!c.attackerCarrier&&!c.fromNextBall&&c.toNextBall)return true;
 if(c.lastTurn&&!c.attackerCarrier&&!c.fromIsNextBall&&c.pilingOn)return true;
 // Original @395–429 compares equal zone counts as square IDs.
 if(c.attackerCarrier)return c.fromZones>c.toZones;
 if(c.destinationNearBoard&&!c.lastTeamToPlay)return true;
 if(c.teamHasBall&&!c.lastTeamToPlay&&c.defenderCanReachBall&&c.defenderZones===0&&!c.otherOpponentPreventsMarking)return true;
 if(c.fromTouchdownArea&&c.teamHasBall)return false;
 if(c.sameTeam)return !c.defenderHasZone;
 if(c.preservesUsefulAssist)return false;
 if(c.blitz){
  const flag=c.defenderHasZone||c.defenderWillBeProne;
  if(flag&&c.closerPredicate)return true;
  if(!flag)return false;
 }
 if(c.allDefenderNeighboursFinished){
  const n=c.enemyStrengths.length;
  if(n&&Math.max(...c.enemyStrengths)+n-1>c.attackerStrength)return false;
  if(c.defenderStrength===c.attackerStrength&&!c.defenderWillBeProne){
   if(c.enemyHasBlock&&!c.attackerBlock)return false;
   if((!c.attackerDodge||c.enemyHasTackle)&&!c.attackerBlock)return false;
  }
 }
 return true;
}
