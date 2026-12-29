import {type MatchState,type Player,type Position,rollD6} from "./state.js";
export type BlockEffect={attackerDown:boolean;defenderDown:boolean;push:boolean};
const near=(a:Position,b:Position)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))===1;
const has=(p:Player,s:string)=>p.skills.includes(s);
export function blockDice(s:MatchState,att:Player,def:Player,ap=att.position){
  if(!ap||!def.position||att.side===def.side||att.posture!=="standing"||def.posture!=="standing"||!near(ap,def.position))throw new Error("invalid block");
  const assists=(actor:Player,target:Player,at:Position)=>s.players.filter(h=>h.id!==att.id&&h.id!==def.id&&h.side===actor.side&&h.position&&h.posture==="standing"&&near(h.position,at)&&(has(h,"Guard")||!s.players.some(o=>o.side!==h.side&&o.id!==target.id&&o.position&&o.posture==="standing"&&near(h.position!,o.position)))).length;
  const a=att.st+assists(att,def,def.position),d=def.st+assists(def,att,ap);
  return {attackerStrength:a,defenderStrength:d,count:a===d?1:Math.max(a,d)>2*Math.min(a,d)?3:2,attackerChooses:a>=d};
}
export function blockEffect(face:number,att:Player,def:Player):BlockEffect{
  if(!Number.isInteger(face)||face<1||face>6)throw new Error("invalid block die");
  return {attackerDown:face===1||(face===2&&!has(att,"Block")),defenderDown:(face===2&&!has(def,"Block"))||face===6||(face===5&&(!has(def,"Dodge")||has(att,"Tackle"))),push:face>=3};
}
export const blockValue=(e:BlockEffect)=>3*Number(e.defenderDown)+Number(e.push)-5*Number(e.attackerDown);
export function blockDistribution(s:MatchState,att:Player,def:Player,ap=att.position){
  const dice=blockDice(s,att,def,ap), counts=new Map<string,{effect:BlockEffect,count:number}>();
  const choose=(a:BlockEffect,b:BlockEffect)=> (dice.attackerChooses?blockValue(b)>blockValue(a):blockValue(b)<blockValue(a))?b:a;
  function visit(depth:number,best?:BlockEffect){
    if(depth===dice.count){const effect=best!,key=JSON.stringify(effect),old=counts.get(key);counts.set(key,{effect,count:(old?.count??0)+1});return;}
    for(let f=1;f<=6;f++){const e=blockEffect(f,att,def);visit(depth+1,best?choose(best,e):e);}
  }
  visit(0);
  return [...counts.values()].map(({effect,count})=>({effect,probability:count/6**dice.count}));
}
export function sampleBlock(s:MatchState,att:Player,def:Player,seed:number){
  const dice=blockDice(s,att,def),faces:number[]=[];let effect:BlockEffect|undefined;
  for(let i=0;i<dice.count;i++){const r=rollD6(seed);seed=r.seed;faces.push(r.value);const e=blockEffect(r.value,att,def);if(!effect||(dice.attackerChooses?blockValue(e)>blockValue(effect):blockValue(e)<blockValue(effect)))effect=e;}
  return {seed,faces,effect:effect!,dice};
}
