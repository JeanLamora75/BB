import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginTurn,beginActivation} from "./activation.js";
import {executeBlitzBlockWithRush} from "./block-action.js";
import {rollD6,type MatchState,type Player} from "./state.js";
const player=(id:string,side:0|1,x:number):Player=>({id,side,position:{x,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false});
const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[player("a",0,5),player("d",1,6)],ball:{kind:"carried",playerId:"d"}};
function turn(spent=6,sprint=false){
 const m={...match,players:match.players.map(p=>p.id==="a"&&sprint?{...p,skills:["Sprint"]}:p)};
 const t=beginActivation(beginTurn(m),"a","blitz");
 return {...t,activation:{...t.activation!,movementSpent:spent}};
}
function seedFor(...faces:number[]){
 for(let seed=1;seed<100000;seed++){
  let s=seed;
  if(faces.every(f=>{const r=rollD6(s);s=r.seed;return r.value===f;}))return seed;
 }
 throw new Error("fixture not found");
}
const options={surf:false,follow:()=>false,rushFacts:{onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false}};
const rolls=(seed:number)=>({seed,dodge:false,sureFeet:false,sureHands:false});
test("successful rush pays one movement and leaves blitz active",()=>{
 const r=executeBlitzBlockWithRush(turn(),"d",rolls(seedFor(4,6)),options);
 assert.equal(r.blockExecuted,true);
 assert.equal(r.turn.activation?.movementSpent,7);
 assert.equal(r.turn.activation?.blockSpent,true);
 assert.equal(r.turnover,false);
 assert.throws(()=>executeBlitzBlockWithRush(r.turn,"d",rolls(1),options),/unavailable/);
});
test("failed rush knocks down attacker without executing block",()=>{
 const r=executeBlitzBlockWithRush(turn(),"d",rolls(seedFor(1)),options);
 assert.equal(r.blockExecuted,false);
 assert.equal(r.turnover,true);
 assert.equal(r.turn.activation,null);
 assert.notEqual(r.turn.match.players[0]!.posture,"standing");
 assert.deepEqual(r.turn.match.players[1],match.players[1]);
 assert.equal(r.rush.events.length,1);
});
test("rush team retry prevents a second team retry on block",()=>{
 const r=executeBlitzBlockWithRush(turn(),"d",rolls(seedFor(1,4,1)),{...options,rushFacts:{...options.rushFacts,onBall:true}});
 assert.equal(r.blockExecuted,true);
 assert.equal(r.rerolled,false);
 assert.equal(r.turnover,true);
 assert.deepEqual(r.turn.match.rerolls,[1,2]);
 assert.deepEqual(r.rush.events.map(e=>e.source),["initial","team"]);
});
test("Sure Feet, blizzard and Sprint use the same rush resolver",()=>{
 const r=executeBlitzBlockWithRush(turn(8,true),"d",{...rolls(seedFor(2,4,6)),sureFeet:true},{...options,blizzard:true});
 assert.equal(r.blockExecuted,true);
 assert.equal(r.turn.activation?.movementSpent,9);
 assert.equal(r.rush.state.sureFeet,false);
 assert.deepEqual(r.rush.events.map(e=>e.source),["initial","skill"]);
 assert.deepEqual(r.turn.match.rerolls,[2,2]);
 assert.throws(()=>executeBlitzBlockWithRush(turn(8),"d",rolls(1),options),/exhausted/);
 assert.throws(()=>executeBlitzBlockWithRush(turn(9,true),"d",rolls(1),options),/exhausted/);
});
