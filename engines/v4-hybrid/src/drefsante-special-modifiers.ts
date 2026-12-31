/** Native armour modifier decisions are independent of random sampling. */
export function stabArmorModifier(stakes:boolean,rosterTeam?:string){
 return Number(stakes&&["KHEMRI","NECROMANTIC","UNDEAD","VAMPIRE"].includes((rosterTeam??"").toUpperCase()));
}
export function foulArmorSkillModifier(chainsaw:boolean,dirtyPlayer:boolean,assists:number,sum:number,av:number){
 const saw=chainsaw?3:0;return saw+Number(dirtyPlayer&&sum+assists+saw===av);
}
