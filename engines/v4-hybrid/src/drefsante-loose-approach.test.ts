import {test} from "node:test";
import assert from "node:assert/strict";
import {selectNativeLooseApproachCandidate,type NativeLooseApproachCandidate} from "./drefsante-loose-approach.js";
const c=(id:string,probability:number,before:number,after:number,minAxisDistance:number):NativeLooseApproachCandidate=>({
 player:{id,side:0,position:{x:1,y:1},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false},
 node:{position:{x:2,y:2},probability,steps:1,previous:null},distanceBefore:before,distanceAfter:after,minAxisDistance
});
test("D07 rapprochement prioritizes route probability and strict progress",()=>{
 assert.equal(selectNativeLooseApproachCandidate([c("near",.9,5,1,1),c("safer",1,5,3,2),c("stationary",1,2,2,0)])?.player.id,"safer");
 assert.equal(selectNativeLooseApproachCandidate([c("near",.9,5,1,1),c("safer",1,5,3,2)],true)?.player.id,"near");
});
test("D07 rapprochement uses native asymmetric .001 tie and axis distance",()=>{
 assert.equal(selectNativeLooseApproachCandidate([c("first",1,6,3,2),c("closer",.9995,6,2,1)])?.player.id,"closer");
 assert.equal(selectNativeLooseApproachCandidate([c("first",1,6,3,2),c("axis",1,6,3,1)])?.player.id,"axis");
 assert.equal(selectNativeLooseApproachCandidate([c("first",1,6,3,2),c("tie",1,6,3,2)])?.player.id,"first");
});
