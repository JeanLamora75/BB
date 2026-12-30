import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import {succeeds} from "./dice.js";
import {jumpUpBlockCheck,replayDrefsanteJumpUp} from "./drefsante-jump-up.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import {generateHybridCandidates} from "./lugl-actions.js";
import type {MatchState,Player} from "./state.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"prone",ma:6,st:3,ag:3,av:8,skills:["Jump Up"],used:false};
const b:Player={...a,id:"b",side:1,posture:"standing",position:{x:6,y:7},skills:[]};
const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,b],ball:{kind:"loose",position:{x:15,y:7}}};
const facts={onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false};
const yes={...facts,nextBall:true};
const options:MacroProjectionOptions={facts:()=>facts,rushFacts:facts,surf:true,follow:()=>true};
function script(...indices:number[]){
 let i=0;
 const draw=(probabilities:readonly number[])=>{const n=indices[i++];assert.ok(n!==undefined&&probabilities[n]!>0,"unexpected draw");return n;};
 return {draw,done:()=>assert.equal(i,indices.length)};
}
const turn=(skills:readonly string[]=a.skills,stock=0)=>beginTurn({...s,players:[{...a,skills},b],rerolls:[stock,0]});
test("Jump Up agility matrix matches native Drefsante rollAgility: all 36 forced dice",()=>{
 const native=["000111","001111","011111","011111","011111","011111"];
 for(let ag=1;ag<=6;ag++)assert.equal([1,2,3,4,5,6].map(d=>Number(succeeds(jumpUpBlockCheck(ag),d))).join(""),native[ag-1]);
});
test("Jump Up failure consumes actor without turnover or target change",()=>{
 const t=turn(),d=script(1);
 const r=replayDrefsanteJumpUp(t,"a","b",undefined,d.draw);d.done();
 assert.equal(r.success,false);assert.equal(r.boundary?.kind,"continue");assert.equal(r.turn.activation,null);
 assert.deepEqual(r.turn.match.players,[{...a,used:true},b]);assert.deepEqual(r.turn.resources,t.resources);
 assert.equal(t.match.players[0]?.used,false);
});
test("Jump Up ordinary retry uses Drefsante facts and the shared stock",()=>{
 const t=turn(a.skills,1),d=script(1,0);
 const r=replayDrefsanteJumpUp(t,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,true);assert.equal(r.turn.activation?.kind,"block");assert.equal(r.turn.match.players[0]?.posture,"standing");
 assert.deepEqual(r.turn.match.rerolls,[0,0]);assert.equal(r.turn.resources.teamReroll,false);
 const no=script(1);const refused=replayDrefsanteJumpUp(t,"a","b",facts,no.draw);no.done();
 assert.equal(refused.success,false);assert.deepEqual(refused.turn.match.rerolls,[1,0]);
 assert.throws(()=>replayDrefsanteJumpUp(t,"a","b",undefined,script(1).draw),/facts/);
});
test("Jump Up Pro succeeds, or retries its own failed 4+ using stock, with Loner",()=>{
 const standard=turn(["Jump Up","Pro"],1);
 let d=script(1,0,0),r=replayDrefsanteJumpUp(standard,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,true);assert.equal(r.proUsed,true);assert.deepEqual(r.turn.match.rerolls,[1,0]);
 d=script(1,1,0,0);r=replayDrefsanteJumpUp(standard,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,true);assert.deepEqual(r.turn.match.rerolls,[0,0]);
 const loner=turn(["Jump Up","Pro","Loner"],1);
 d=script(1,1,1);r=replayDrefsanteJumpUp(loner,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,false);assert.equal(r.proUsed,true);assert.deepEqual(r.turn.match.rerolls,[0,0]);
 d=script(1,1,0,1);r=replayDrefsanteJumpUp(loner,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,false);assert.deepEqual(r.turn.match.rerolls,[0,0]);
});
test("Jump Up Loner consumes reroll even when denied; a second agility failure cannot retry",()=>{
 const t=turn(["Jump Up","Loner"],2);
 let d=script(1,1),r=replayDrefsanteJumpUp(t,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,false);assert.deepEqual(r.turn.match.rerolls,[1,0]);assert.equal(r.turn.resources.teamReroll,false);
 d=script(1,0,1);r=replayDrefsanteJumpUp(t,"a","b",yes,d.draw);d.done();
 assert.equal(r.success,false);assert.deepEqual(r.turn.match.rerolls,[1,0]);
});
test("generated Jump Up macro composes the gate and LUGL block without intermediate normalization",()=>{
 const t=turn();
 const c=generateHybridCandidates(t,{allows:()=>true,shortBlitzAlternatives:true}).find(c=>c.action.kind==="jumpUpBlock");
 assert.ok(c);
 const r=projectLuglMacro(t,c.action,options,0,4096);
 assert.equal(r.capped,false);
 assert.ok(Math.abs(r.rawMass-1)<1e-6);
 const failed=r.outcomes.filter(o=>o.state.boundary?.kind==="continue"&&o.state.turn.match.players[0]?.posture==="prone");
 assert.equal(failed.length,1);assert.ok(Math.abs(failed[0]!.probability-1/6)<1e-6);
 assert.deepEqual(failed[0]!.state.turn.match.players,[{...a,used:true},b]);
 assert.ok(r.outcomes.some(o=>o.state.boundary?.kind==="turnEnd"));
 assert.ok(r.outcomes.every(o=>o.state.turn.activation===null));
 assert.deepEqual(t.match.players,[a,b]);
});
test("Jump Up rejects illegal targets or actors before drawing",()=>{
 const t=turn();
 assert.throws(()=>replayDrefsanteJumpUp(t,"a","missing",undefined,script().draw),/ineligible/);
 assert.throws(()=>replayDrefsanteJumpUp(turn([]),"a","b",undefined,script().draw),/ineligible/);
});
