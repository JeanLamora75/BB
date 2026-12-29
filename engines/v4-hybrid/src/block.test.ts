import { test } from "node:test";
import { strict as assert } from "node:assert";
import { blockDice, blockDistribution, blockEffect, sampleBlock, sampleBlockWithReroll, selectBlockFace, type BlockPolicy } from "./block.js";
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
