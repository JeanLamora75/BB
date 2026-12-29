import {canUseTeamReroll,consumeTeamReroll,type TurnState} from "./activation.js";
import {type MatchState,type Player,type Position,rollD6} from "./state.js";
import {chooseBlockFace,blockReroll,type BlockFace} from "./reactions.js";
export type BlockPolicy={kind:"existing"}|{kind:"drefsante";surf:boolean};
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
const faceNames:readonly BlockFace[]=["attackerDown","bothDown","push","push","stumbles","defenderDown"];
export function selectBlockFace(faces:readonly number[],att:Player,def:Player,attackerChooses:boolean,policy:BlockPolicy={kind:"existing"}):number{
  if(!faces.length||faces.some(f=>!Number.isInteger(f)||f<1||f>6))throw new Error("invalid block dice");
  if(policy.kind==="drefsante")return faces[chooseBlockFace(faces.map(f=>faceNames[f-1]!),{sameTeam:att.side===def.side,surf:policy.surf,attackerSkills:att.skills,defenderSkills:def.skills},attackerChooses)]!;
  return faces.reduce((a,b)=>{
    const av=blockValue(blockEffect(a,att,def)),bv=blockValue(blockEffect(b,att,def));
    return (attackerChooses?bv>av:bv<av)?b:a;
  });
}
export function blockDistribution(s:MatchState,att:Player,def:Player,ap=att.position,policy:BlockPolicy={kind:"existing"}){
  const dice=blockDice(s,att,def,ap),counts=new Map<string,{effect:BlockEffect,count:number}>();
  const faces:number[]=[];
  function visit(){
    if(faces.length===dice.count){
      const effect=blockEffect(selectBlockFace(faces,att,def,dice.attackerChooses,policy),att,def);
      const key=JSON.stringify(effect),old=counts.get(key);
      counts.set(key,{effect,count:(old?.count??0)+1});return;
    }
    for(let f=1;f<=6;f++){faces.push(f);visit();faces.pop();}
  }
  visit();
  return [...counts.values()].map(({effect,count})=>({effect,probability:count/6**dice.count}));
}
export function sampleBlock(s:MatchState,att:Player,def:Player,seed:number,policy:BlockPolicy={kind:"existing"}){
  const dice=blockDice(s,att,def),faces:number[]=[];
  for(let i=0;i<dice.count;i++){const r=rollD6(seed);seed=r.seed;faces.push(r.value);}
  const effect=blockEffect(selectBlockFace(faces,att,def,dice.attackerChooses,policy),att,def);
  return {seed,faces,effect,dice};
}

export function sampleBlockWithReroll(t:TurnState,attackerId:string,defenderId:string,seed:number,surf:boolean){
  const a=t.activation;
  if(!a||a.playerId!==attackerId||(a.kind!=="block"&&a.kind!=="blitz"))throw new Error("block activation required");
  const att=t.match.players.find(p=>p.id===attackerId),def=t.match.players.find(p=>p.id===defenderId);
  if(!att||!def||att.side!==t.match.activeSide)throw new Error("invalid block actors");
  const policy:BlockPolicy={kind:"drefsante",surf};
  const first=sampleBlock(t.match,att,def,seed,policy);
  const selected=selectBlockFace(first.faces,att,def,first.dice.attackerChooses,policy);
  const wants=wantsBlockReroll(t.match,att,def,selected,surf);
  if(!wants||!canUseTeamReroll(t))return {turn:t,result:first,first,rerolled:false};
  const turn=consumeTeamReroll(t);
  const result=sampleBlock(turn.match,att,def,first.seed,policy);
  return {turn,result,first,rerolled:true};
}

function wantsBlockReroll(s:MatchState,att:Player,def:Player,selected:number,surf:boolean):boolean{
  return blockReroll({face:faceNames[selected-1]!,defenderCarrier:s.ball.kind==="carried"&&s.ball.playerId===def.id,sameTeam:att.side===def.side,surf,attackerSkills:att.skills,defenderSkills:def.skills});
}
export function blockDistributionWithReroll(t:TurnState,att:Player,def:Player,surf:boolean,ap=att.position){
  const policy:BlockPolicy={kind:"drefsante",surf};
  const dice=blockDice(t.match,att,def,ap),total=6**dice.count;
  const available=canUseTeamReroll(t);
  const counts=new Map<string,{effect:BlockEffect;rerolled:boolean;count:number}>();
  const add=(effect:BlockEffect,rerolled:boolean,count:number)=>{
    const key=JSON.stringify({effect,rerolled}),old=counts.get(key);
    counts.set(key,{effect,rerolled,count:(old?.count??0)+count});
  };
  let retries=0;
  for(let n=0;n<total;n++){
    const faces=Array.from({length:dice.count},(_,i)=>Math.floor(n/6**i)%6+1);
    const selected=selectBlockFace(faces,att,def,dice.attackerChooses,policy);
    if(available&&wantsBlockReroll(t.match,att,def,selected,surf))retries++;
    else add(blockEffect(selected,att,def),false,total);
  }
  if(retries)for(let n=0;n<total;n++){
    const faces=Array.from({length:dice.count},(_,i)=>Math.floor(n/6**i)%6+1);
    const selected=selectBlockFace(faces,att,def,dice.attackerChooses,policy);
    add(blockEffect(selected,att,def),true,retries);
  }
  return [...counts.values()].map(({effect,rerolled,count})=>({effect,rerolled,probability:count/(total*total),turn:rerolled?consumeTeamReroll(t):t}));
}
