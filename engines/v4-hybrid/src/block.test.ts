import { test } from "node:test";
import { strict as assert } from "node:assert";
import { blockDice, blockDistribution, blockEffect, sampleBlock, selectBlockFace, type BlockPolicy } from "./block.js";
import type { MatchState, Player } from "./state.js";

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
