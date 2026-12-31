import { rollD6 } from "./state.js";
export type Injury = "prone" | "stunned" | "ko" | "cas";
export type InjuryResult = Readonly<{ seed: number; armour: number; injuryRoll: number | null; outcome: Injury }>;
export function twoD6(seed: number) {
  const a = rollD6(seed), b = rollD6(a.seed);
  return { seed: b.seed, value: a.value + b.value };
}
// V4 AV is the classic characteristic, not LUGL's minimum breaking roll.
// Mighty Blow is spent on armour only when necessary; otherwise on injury.
export function classifyInjury(total: number, thickSkull: boolean, niggling = 0): Injury {
  if (!Number.isInteger(total) || total < 2 || total > 12) throw new Error("invalid injury roll");
  if (!Number.isSafeInteger(niggling) || niggling < 0) throw new Error("invalid niggling injuries");
  total += niggling;
  return total >= 10 ? "cas" : total >= (thickSkull ? 9 : 8) ? "ko" : "stunned";
}
export function resolveInjury(av: number, thickSkull: boolean, seed: number, mightyBlow = false, niggling = 0): InjuryResult {
  validateArmour(av);
  const a = twoD6(seed);
  if (!breaksArmour(av,a.value,mightyBlow)) return { seed: a.seed, armour: a.value, injuryRoll: null, outcome: "prone" };
  const b = twoD6(a.seed);
  return { seed: b.seed, armour: a.value, injuryRoll: b.value, outcome: injuryAfterArmour(av,a.value,b.value,thickSkull,mightyBlow,niggling) };
}

function validateArmour(av:number){
 if(!Number.isInteger(av)||av<1||av>12)throw new Error("invalid armour");
}
function breaksArmour(av:number,total:number,mightyBlow:boolean){
 return total+Number(mightyBlow)>av;
}
function injuryAfterArmour(av:number,armour:number,total:number,thickSkull:boolean,mightyBlow:boolean,niggling:number):Injury{
 return classifyInjury(Math.min(12,total+Number(mightyBlow&&armour>av)),thickSkull,niggling);
}
export function projectInjury(av:number,thickSkull:boolean,mightyBlow=false,niggling=0):ReadonlyArray<{outcome:Injury;probability:number}>{
 validateArmour(av);
 const counts:Record<Injury,number>={prone:0,stunned:0,ko:0,cas:0};
 for(let a=2;a<=12;a++){
  const weight=6-Math.abs(7-a);
  if(!breaksArmour(av,a,mightyBlow)){counts.prone+=weight*36;continue;}
  for(let b=2;b<=12;b++){
   counts[injuryAfterArmour(av,a,b,thickSkull,mightyBlow,niggling)]+=weight*(6-Math.abs(7-b));
  }
 }
 return (Object.keys(counts) as Injury[]).filter(outcome=>counts[outcome]>0).map(outcome=>({outcome,probability:counts[outcome]/1296}));
}
