import {test} from "node:test";
import assert from "node:assert/strict";
import {luglBlockDistribution} from "./lugl-block-distribution.js";
import type {Player} from "./state.js";
const player=(skills:string[])=>({id:"p",side:0,position:null,posture:"standing",ma:6,st:3,ag:3,av:8,skills,used:false} as Player);
test("native one die order and f32 accumulation",()=>{
 const r=luglBlockDistribution(player([]),player([]),1,true);
 assert.deepEqual(r.map(o=>o.effect),[
 {attackerDown:true,defenderDown:false,push:false},
 {attackerDown:true,defenderDown:true,push:false},
 {attackerDown:false,defenderDown:false,push:true},
 {attackerDown:false,defenderDown:true,push:true}]);
 const p=Math.fround(1/6);
 assert.deepEqual(r.map(o=>o.probability),[p,p,Math.fround(p+p),Math.fround(p+p)]);
});
test("native chooser and skill combinations preserve mass within f32 error",()=>{
 for(const n of [1,2,3])for(const chooser of [true,false])for(const a of [[],["Block"],["Tackle"],["Block","Tackle"]])for(const d of [[],["Block"],["Dodge"],["Block","Dodge"]]){
 const r=luglBlockDistribution(player(a),player(d),n,chooser);
 assert.ok(Math.abs(r.reduce((s,o)=>s+o.probability,0)-1)<0.00001);
 assert.equal(new Set(r.map(o=>JSON.stringify(o.effect))).size,r.length);
 }
});
test("two dice attacker skull mass differs from defender choice",()=>{
 const a=player([]),d=player([]);
 const skull=(chooser:boolean)=>luglBlockDistribution(a,d,2,chooser)[0]!.probability;
 assert.equal(skull(true),Math.fround(1/36));
 let p=0;for(let i=0;i<11;i++)p=Math.fround(p+Math.fround(1/36));
 assert.equal(skull(false),p);
});
