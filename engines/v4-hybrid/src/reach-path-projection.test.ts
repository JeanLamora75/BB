import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginTurn,beginActivation} from "./activation.js";
import {projectReachPath} from "./reach-path-projection.js";
import type {MatchState,Player} from "./state.js";
const p:Player={id:"p",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:["Dodge"],used:false};
const enemy:Player={...p,id:"e",side:1,position:{x:6,y:8},skills:[]};
const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[p,enemy],ball:{kind:"offPitch"}};
const initial={dodge:false,sureFeet:false,sureHands:false,teamRerolls:2,teamRerollUsed:false};
const noTeam={useTeam:()=>false};
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);
test("two ordinary dodges consume Dodge at most once across the path",()=>{
 const t=beginActivation(beginTurn(match),p.id,"move");
 const path=[{x:6,y:7},{x:7,y:6}];
 const before=JSON.stringify(t);
 const plain=projectReachPath(t,path,initial,noTeam);
 const skill=projectReachPath(t,path,{...initial,dodge:true},noTeam);
 assert.deepEqual(plain.checks.map(c=>c.kind),["dodge","dodge"]);
 // First dodge into one zone: 4+, second into zero zones: 3+.
 close(plain.successProbability,1/3);
 close(skill.successProbability,11/18);
 close(skill.branches.reduce((s,b)=>s+b.probability,0),1);
 assert.equal(JSON.stringify(t),before);
});
test("two rushes share Sure Feet and a single team reroll",()=>{
 const actor={...p,ma:0,skills:["Sure Feet"]};
 const t=beginActivation(beginTurn({...match,players:[actor]}),p.id,"move");
 const path=[{x:6,y:7},{x:7,y:7}];
 const plain=projectReachPath(t,path,initial,noTeam);
 const skill=projectReachPath(t,path,{...initial,sureFeet:true},noTeam);
 const both=projectReachPath(t,path,{...initial,sureFeet:true},{useTeam:()=>true});
 close(plain.successProbability,25/36);
 close(skill.successProbability,25/27);
 close(both.successProbability,1225/1296);
 assert.ok(both.branches.every(b=>b.state.teamRerolls>=1));
 close(both.branches.reduce((s,b)=>s+b.probability,0),1);
});
test("path projection rejects illegal and post-terminal movement",()=>{
 const t=beginActivation(beginTurn({...match,players:[p],ball:{kind:"loose",position:{x:6,y:7}}}),p.id,"move");
 assert.throws(()=>projectReachPath(t,[{x:8,y:7}],initial,noTeam),/invalid adjacent/);
 assert.throws(()=>projectReachPath(t,[{x:6,y:7},{x:7,y:7}],initial,noTeam),/terminal square/);
 const r=projectReachPath(t,[{x:6,y:7}],{...initial,sureHands:true},noTeam);
 close(r.successProbability,8/9);
});

import {calculateReach} from "./reach.js";
import {evaluateSelectedReachPath} from "./reach-path-projection.js";
test("selected Reach node retains native probability beside exact retry projection",()=>{
 const actor={...p,ma:1,skills:["Sure Feet"]};
 const board={...match,players:[actor]};
 const t=beginActivation(beginTurn(board),actor.id,"move");
 const node=calculateReach(t.match,actor).destinations.get(7*26+7)!;
 const result=evaluateSelectedReachPath(t,node,{...initial,sureFeet:true},noTeam);
 // LUGL BB2016 includes Sure Feet in its native f32 estimate.
 assert.ok(Math.abs(result.nativeProbability-35/36)<1e-7);
 // The physical projection retains exact probability and actual retry availability.
 close(result.projectedProbability,35/36);
 const consumed=evaluateSelectedReachPath(t,node,initial,noTeam);
 assert.equal(consumed.nativeProbability,result.nativeProbability);
 close(consumed.projectedProbability,5/6);
 assert.equal(result.node,node);
 assert.equal(result.path.length,2);
 const other={...actor,position:{x:4,y:7}};
 const wrong=calculateReach({...board,players:[other]},other).destinations.get(7*26+6)!;
 assert.throws(()=>evaluateSelectedReachPath(t,wrong,initial,noTeam),/origin/);
});
