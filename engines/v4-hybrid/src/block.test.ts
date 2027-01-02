import { test } from "node:test";
import { strict as assert } from "node:assert";
import { blockDice, blockDistribution, blockDistributionWithReroll, blockEffect, sampleBlock, sampleBlockWithReroll, resolveDrefsanteBlockReroll, selectBlockFace, type BlockPolicy } from "./block.js";
import { rollD6,type MatchState,type Player } from "./state.js";

const player=(id:string,side:0|1,x:number,st:number,skills:readonly string[]=[]):Player=>({
  id,side,position:{x,y:7},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false
});
const policies:BlockPolicy[]=[{kind:"existing"},{kind:"drefsante",surf:false},{kind:"drefsante",surf:true}];
const fixture=(a:number,d:number)=>{
  const att=player("a",0,5,a,["Block"]),def=player("d",1,6,d,["Dodge"]);
  const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[att,def],ball:{kind:"offPitch"}};
  return {s,att,def};
};
test("block selection respects chooser and Drefsante surf preference",()=>{
  const {att,def}=fixture(4,3);
  assert.equal(selectBlockFace([1,6],att,def,true),6);
  assert.equal(selectBlockFace([1,6],att,def,false),1);
  assert.equal(selectBlockFace([2,3],att,def,true,{kind:"drefsante",surf:true}),3);
  assert.equal(selectBlockFace([2,3],att,def,true,{kind:"drefsante",surf:false}),2);
  assert.throws(()=>selectBlockFace([],att,def,true),/invalid/);
});
test("projection matches exhaustive dice tuples and sampled selection",()=>{
  for(const [a,d] of [[3,3],[4,3],[7,3],[3,4],[3,7]]){
    const {s,att,def}=fixture(a!,d!);
    const dice=blockDice(s,att,def);
    for(const policy of policies){
      const expected=new Map<string,number>();
      for(let n=0;n<6**dice.count;n++){
        const faces=Array.from({length:dice.count},(_,i)=>Math.floor(n/6**i)%6+1);
        const key=JSON.stringify(blockEffect(selectBlockFace(faces,att,def,dice.attackerChooses,policy),att,def));
        expected.set(key,(expected.get(key)??0)+1);
      }
      const dist=blockDistribution(s,att,def,att.position,policy);
      assert.equal(dist.length,expected.size);
      assert.ok(Math.abs(dist.reduce((sum,e)=>sum+e.probability,0)-1)<1e-12);
      for(const e of dist)assert.equal(e.probability,(expected.get(JSON.stringify(e.effect))??0)/6**dice.count);
      for(let seed=1;seed<=64;seed++){
        const sample=sampleBlock(s,att,def,seed,policy);
        assert.deepEqual(sample.effect,blockEffect(selectBlockFace(sample.faces,att,def,dice.attackerChooses,policy),att,def));
      }
    }
  }
});
 
import {beginTurn,beginActivation,finishActivation,canUseTeamReroll,consumeTeamReroll} from "./activation.js";

test("team reroll persists across activations and resets next turn",()=>{
  const {s}=fixture(3,3);
  const extra=player("b",0,10,3);
  const initial=beginTurn({...s,players:[...s.players,extra]});
  const first=beginActivation(initial,"a","block");
  const spent=consumeTeamReroll(first);
  assert.deepEqual(spent.match.rerolls,[1,2]);
  assert.deepEqual(initial.match.rerolls,[2,2]);
  const next=beginActivation(finishActivation(spent),"b","move");
  assert.equal(canUseTeamReroll(next),false);
  assert.throws(()=>consumeTeamReroll(next),/unavailable/);
  assert.equal(canUseTeamReroll(beginTurn(next.match)),true);
  assert.equal(canUseTeamReroll(beginTurn({...s,rerolls:[0,2]})),false);
});
test("Drefsante block reroll consumes exactly one stock and never retries recursively",()=>{
  const {s}=fixture(3,3);
  const t=beginActivation(beginTurn(s),"a","block");
  let found=0;
  for(let seed=1;seed<=256;seed++){
    const r=sampleBlockWithReroll(t,"a","d",seed,false);
    if(!r.rerolled)continue;
    found++;
    assert.deepEqual(r.turn.match.rerolls,[1,2]);
    assert.equal(canUseTeamReroll(r.turn),false);
    const att=s.players[0]!,def=s.players[1]!;
    assert.deepEqual(r.result,sampleBlock(r.turn.match,att,def,r.first.seed,{kind:"drefsante",surf:false}));
    const unavailable=sampleBlockWithReroll({...t,resources:{...t.resources,teamReroll:false}},"a","d",seed,false);
    assert.equal(unavailable.rerolled,false);
    assert.deepEqual(unavailable.result,r.first);
    const empty=sampleBlockWithReroll({...t,match:{...t.match,rerolls:[0,2]}},"a","d",seed,false);
    assert.equal(empty.rerolled,false);
    assert.deepEqual(empty.turn.match.rerolls,[0,2]);
  }
  assert.ok(found>0);
});

test("exact reroll projection conserves mass and matches one-die reference",()=>{
 const {s,att,def}=fixture(3,3);
 const t=beginActivation(beginTurn(s),"a","block");
 const dist=blockDistributionWithReroll(t,att,def,false);
 const retry=dist.filter(e=>e.rerolled).reduce((sum,e)=>sum+e.probability,0);
 assert.ok(Math.abs(retry-1/6)<1e-12);
 assert.ok(Math.abs(dist.reduce((sum,e)=>sum+e.probability,0)-1)<1e-12);
 for(const e of dist){
  assert.deepEqual(e.turn.match.rerolls,e.rerolled?[1,2]:[2,2]);
  assert.equal(canUseTeamReroll(e.turn),!e.rerolled);
 }
 assert.deepEqual(t.match.rerolls,[2,2]);
 const down=JSON.stringify(blockEffect(1,att,def));
 assert.ok(Math.abs(dist.filter(e=>JSON.stringify(e.effect)===down).reduce((sum,e)=>sum+e.probability,0)-1/36)<1e-12);
});
test("reroll projection supports both choosers and unavailable resources",()=>{
 for(const [a,d] of [[3,3],[4,3],[7,3],[3,4],[3,7]]){
  const {s,att,def}=fixture(a!,d!);
  const t=beginActivation(beginTurn(s),"a","block");
  for(const surf of [false,true]){
   const dist=blockDistributionWithReroll(t,att,def,surf);
   assert.ok(Math.abs(dist.reduce((sum,e)=>sum+e.probability,0)-1)<1e-12);
   for(let seed=1;seed<=64;seed++){
    const sample=sampleBlockWithReroll(t,"a","d",seed,surf);
    assert.ok(dist.some(e=>e.rerolled===sample.rerolled&&JSON.stringify(e.effect)===JSON.stringify(sample.result.effect)));
   }
   for(const unavailable of [consumeTeamReroll(t),{...t,match:{...t.match,rerolls:[0,2] as const}}]){
    const projected=blockDistributionWithReroll(unavailable,att,def,surf);
    const base=blockDistribution(s,att,def,att.position,{kind:"drefsante",surf});
    assert.equal(projected.length,base.length);
    for(const e of projected){
     assert.equal(e.rerolled,false);
     assert.equal(e.turn,unavailable);
     assert.equal(e.probability,base.find(b=>JSON.stringify(b.effect)===JSON.stringify(e.effect))?.probability);
    }
   }
  }
 }
});

test("D17 negative dice use attacker preference for retry and defender preference for result",()=>{
 const {s,att,def}=fixture(3,4),t=beginActivation(beginTurn(s),"a","block");
 let seed=1;
 for(;seed<100000;seed++){const a=rollD6(seed),b=rollD6(a.seed);if(a.value===1&&b.value===6)break;}
 assert.ok(seed<100000);
 const result=sampleBlockWithReroll(t,att.id,def.id,seed,false);
 assert.equal(result.rerolled,false);
 assert.equal(result.result.effect.attackerDown,true);
 assert.equal(result.turn,t);
 const dist=blockDistributionWithReroll(t,att,def,false);
 // Only a double skull is worth retrying with the attacker's Block skill.
 assert.equal(dist.filter(x=>x.rerolled).reduce((sum,x)=>sum+x.probability,0),1/36);
});
test("D17 Pro and Loner preserve resource use in simulation and projection",()=>{
 for(const skills of [["Pro"],["Loner"],["Pro","Loner"]]){
  const {s,def}=fixture(3,3),att=player("a",0,5,3,skills);
  const t=beginActivation(beginTurn({...s,players:[att,def],ball:{kind:"carried",playerId:"d"}}),"a","block");
  const dist=blockDistributionWithReroll(t,att,def,false);
  assert.ok(Math.abs(dist.reduce((sum,e)=>sum+e.probability,0)-1)<1e-12);
  for(let seed=1;seed<=256;seed++){
   const r=sampleBlockWithReroll(t,"a","d",seed,false);
   assert.ok(dist.some(e=>e.rerolled===r.rerolled&&JSON.stringify(e.effect)===JSON.stringify(r.result.effect)&&JSON.stringify(e.turn)===JSON.stringify(r.turn)));
  }
  assert.ok(dist.some(e=>!e.rerolled&&e.turn.match.rerolls[0]===1));
  if(skills.includes("Pro"))assert.ok(dist.some(e=>e.rerolled&&e.turn.match.rerolls[0]===2&&e.turn.match.players[0]?.usedSkills?.includes("Pro")));
  const unavailable={...t,resources:{...t.resources,teamReroll:false}};
  const noTeam=resolveDrefsanteBlockReroll(unavailable,att,def,[1],false,()=>true);
  assert.equal(noTeam.retry,skills.includes("Pro"));
  assert.deepEqual(noTeam.turn.match.rerolls,[2,2]);
 }
});
