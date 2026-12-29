import {test} from "node:test";
import {strict as assert} from "node:assert";
import {nativePathProbability} from "./drefsante-path-probability.js";
import {nativeMovementProbabilityChecks} from "./drefsante-probability-checks.js";
import {assessNativeTackleOrLeap} from "./drefsante-tackle-probability.js";
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-12);
test("ordinary checks multiply without rerolls",()=>{
 near(nativePathProbability([{value:0.5,hasSkillReroll:false},{value:0.8,hasSkillReroll:false}]).probability,0.4);
});
test("shared skill accumulator affects subsequent checks",()=>{
 const r=nativePathProbability([{value:0.5,hasSkillReroll:true},{value:0.5,hasSkillReroll:true}]);
 near(r.probability,0.75*0.6875);near(r.skillUsed,0.4375);
});
test("Pro accumulator affects subsequent checks",()=>{
 const r=nativePathProbability([{value:0.5,hasSkillReroll:false},{value:0.5,hasSkillReroll:false}],true);
 near(r.probability,0.625*0.609375);near(r.proUsed,0.234375);
});
test("movement check order and skill eligibility",()=>{
 assert.deepEqual(nativeMovementProbabilityChecks([{dodgeOrLeap:0.5,leap:false,canUseSkillReroll:true,avoidTentacles:0.75,gfi:5/6}],{dodge:true,sureFeet:true}),[
 {value:0.75,hasSkillReroll:false},{value:0.5,hasSkillReroll:true},{value:5/6,hasSkillReroll:true}]);
});
test("Tackle suppresses Dodge and Break Tackle availability changes agility",()=>{
 const actor={ag:3,st:5,skills:["Break Tackle","Dodge"]};
 const opponents=[{strength:3,skills:["Tackle"],adjacentToDestination:true}];
 const available=assessNativeTackleOrLeap(actor,1,2,opponents,false,false);
 const spent=assessNativeTackleOrLeap(actor,1,2,opponents,false,true);
 assert.equal(available.canUseSkillReroll,false);
 assert.ok(available.dodgeOrLeap>spent.dodgeOrLeap);
});
