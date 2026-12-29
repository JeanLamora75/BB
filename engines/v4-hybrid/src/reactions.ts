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
