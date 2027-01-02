import {canUseTeamReroll,consumeTeamReroll,type TurnState} from "./activation.js";
import {type MatchState,type Player,type Position,rollD6} from "./state.js";
import {chooseBlockFace,blockReroll,type BlockFace} from "./reactions.js";
import {ordinaryRerollFacts,wantsOrdinaryTeamReroll} from "./ordinary-reroll-policy.js";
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
  let cursor=first.seed;
  const decision=resolveDrefsanteBlockReroll(t,att,def,first.faces,surf,()=>{const r=rollD6(cursor);cursor=r.seed;return r.value>=4;});
  if(!decision.retry)return {turn:decision.turn,result:{...first,seed:cursor},first,rerolled:false};
  const result=sampleBlock(decision.turn.match,att,def,cursor,policy);
  return {turn:decision.turn,result,first,rerolled:true};
}

// DialogPresenter asks the attacker's AI whether to reroll, regardless of
// which team will actually choose the block die. Pro and team rerolls are
// independent resources; a failed Loner test still spends the team stock.
export function resolveDrefsanteBlockReroll(t:TurnState,att:Player,def:Player,faces:readonly number[],surf:boolean,success4Plus:()=>boolean){
  let turn=t;
  const selected=selectBlockFace(faces,att,def,true,{kind:"drefsante",surf});
  const wants=blockReroll({face:faceNames[selected-1]!,defenderCarrier:t.match.ball.kind==="carried"&&t.match.ball.playerId===def.id,sameTeam:att.side===def.side,surf,attackerSkills:att.skills,defenderSkills:def.skills});
  if(!wants)return {turn,retry:false};
  const team=(ordinary:boolean)=>{
    if(att.side!==turn.match.activeSide||!canUseTeamReroll(turn))return false;
    if(ordinary&&!wantsOrdinaryTeamReroll(turn,ordinaryRerollFacts(turn.match,att)))return false;
    turn=consumeTeamReroll(turn);
    return !has(att,"Loner")||success4Plus();
  };
  const actual=turn.match.players.find(p=>p.id===att.id)??att;
  if(has(actual,"Pro")&&!actual.usedSkills?.includes("Pro")){
    turn={...turn,match:{...turn.match,players:turn.match.players.map(p=>p.id===att.id?{...p,usedSkills:[...(p.usedSkills??[]),"Pro"]}:p)}};
    if(success4Plus())return {turn,retry:true};
    // A failed Pro roll can itself be retried under the ordinary policy.
    const retry=team(true)&&success4Plus();
    return {turn,retry};
  }
  const retry=team(false);
  return {turn,retry};
}
export function blockDistributionWithReroll(t:TurnState,att:Player,def:Player,surf:boolean,ap=att.position){
  const policy:BlockPolicy={kind:"drefsante",surf};
  const dice=blockDice(t.match,att,def,ap),total=6**dice.count;
  const second=blockDistribution(t.match,att,def,ap,policy);
  const counts=new Map<string,{effect:BlockEffect;rerolled:boolean;count:number;turn:TurnState}>();
  const pro=has(att,"Pro")&&!t.match.players.find(p=>p.id===att.id)?.usedSkills?.includes("Pro");
  const prefixes=pro?(has(att,"Loner")?8:4):has(att,"Loner")?2:1;
  const actor={...att,position:ap};
  const add=(effect:BlockEffect,rerolled:boolean,count:number,turn:TurnState)=>{
    const key=JSON.stringify([effect,rerolled,turn.match.rerolls,turn.resources.teamReroll,turn.match.players.find(p=>p.id===att.id)?.usedSkills]),old=counts.get(key);
    counts.set(key,{effect,rerolled,turn,count:(old?.count??0)+count});
  };
  // At most three independent 4+ tests: initial Pro, Loner, retried Pro.
  // Enumerate the applicable prefixes, including duplicates of shorter chains.
  for(let n=0;n<total;n++){
    const faces=Array.from({length:dice.count},(_,i)=>Math.floor(n/6**i)%6+1);
    const selected=selectBlockFace(faces,att,def,dice.attackerChooses,policy);
    for(let bits=0;bits<prefixes;bits++){
      let i=0;
      const decision=resolveDrefsanteBlockReroll(t,actor,def,faces,surf,()=>Boolean(bits&(1<<i++)));
      if(decision.retry)for(const r of second)add(r.effect,true,Math.round(r.probability*total),decision.turn);
      else add(blockEffect(selected,att,def),false,total,decision.turn);
    }
  }
  return [...counts.values()].map(({count,...r})=>({...r,probability:count/(prefixes*total*total)}));
}
