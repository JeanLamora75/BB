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
