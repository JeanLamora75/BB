/** Native armour modifier decisions are independent of random sampling. */
export function stabArmorModifier(stakes:boolean,rosterTeam?:string){
 return Number(stakes&&["KHEMRI","NECROMANTIC","UNDEAD","VAMPIRE"].includes((rosterTeam??"").toUpperCase()));
}
export function foulArmorSkillModifier(chainsaw:boolean,dirtyPlayer:boolean,_assists:number,_sum:number,_av:number){
 return (chainsaw?3:0)+Number(dirtyPlayer);
}

/** Native displays the +1 even if no skill use is recorded. The Dirty
 * Player resource is marked spent only when the unmodified result equals AV. */
export function foulDirtySpent(chainsaw:boolean,dirtyPlayer:boolean,assists:number,sum:number,av:number){
 return dirtyPlayer&&sum+assists+(chainsaw?3:0)===av;
}
