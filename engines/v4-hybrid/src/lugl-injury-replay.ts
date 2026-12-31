import type {SelectiveDraw} from "./lugl-enumeration.js";
import type {Injury} from "./injury.js";
const f=Math.fround;
export const luglPmf2d6=(n:number)=>f(n>=2&&n<=12?(6-Math.abs(7-n))/36:0);
export const luglP2d6Ge=(n:number)=>f(Array.from({length:11},(_,i)=>i+2).reduce((s,k)=>s+(k>=n?6-Math.abs(7-k):0),0)/36);
// Native knock_down: armour categories, then injury categories, not individual dice.
// V4 classic AV is one less than the native breaking target.
export function replayLuglInjury(av:number,thickSkull:boolean,mightyBlow:boolean,draw:SelectiveDraw,niggling=0):Injury{
 if(!Number.isInteger(av)||av<1||av>12)throw new Error("invalid armour");
 const outright=luglP2d6Ge(av+1),byMb=mightyBlow?luglPmf2d6(av):0;
 const k=draw([f(f(1-outright)-byMb),byMb,outright]);
 if(k===0)return "prone";
 const b=Number(mightyBlow&&k===2)+niggling;
 const cas=luglP2d6Ge(10-b);
 const stun=f(f(1-luglP2d6Ge(8-b))+(thickSkull?luglPmf2d6(8-b):0));
 return (["stunned","ko","cas"] as const)[draw([stun,f(f(1-stun)-cas),cas])]!;
}
