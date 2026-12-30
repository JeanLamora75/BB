import {blockEffect,blockValue,type BlockEffect} from "./block.js";
import type {Player} from "./state.js";
// Native game.rs block_dist: least significant die first, strict best/worst,
// first occurrence order, f32 accumulation for every elementary combination.
// Dice count and chooser are supplied by the native candidate/physical layer.
export function luglBlockDistribution(att:Player,def:Player,count:number,attackerChooses:boolean){
 if(!Number.isInteger(count)||count<1||count>3)throw new Error("invalid block dice count");
 const total=6**count,unit=Math.fround(1/total);
 const out:{effect:BlockEffect;probability:number}[]=[];
 for(let c=0;c<total;c++){
  let x=c;
  let best:BlockEffect|undefined;
  for(let i=0;i<count;i++){
   const effect=blockEffect(x%6+1,att,def);
   x=Math.floor(x/6);
   if(!best||(attackerChooses?blockValue(effect)>blockValue(best):blockValue(effect)<blockValue(best)))best=effect;
  }
  const effect=best!;
  const old=out.find(o=>o.effect.attackerDown===effect.attackerDown&&o.effect.defenderDown===effect.defenderDown&&o.effect.push===effect.push);
  if(old)old.probability=Math.fround(old.probability+unit);
  else out.push({effect,probability:unit});
 }
 return out;
}
