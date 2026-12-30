import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginTurn,beginActivation} from "./activation.js";
import {executeBlitzBlockWithRush,executeBlockAction,projectBlockAction,projectBlitzBlockWithRush} from "./block-action.js";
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

import {projectBlock,applyBlock} from "./block-transition.js";
test("block action projection conserves mass and shared reroll stock",()=>{
 const t=turn(0),before=JSON.stringify(t),r=projectBlockAction(t,"d",options);
 assert.ok(Math.abs(r.branches.reduce((n,b)=>n+b.probability,0)+r.unresolvedProbability-1)<1e-10);
 assert.ok(r.branches.some(b=>b.rerolled));
 assert.ok(r.branches.some(b=>b.turnover));
 for(const b of r.branches){
  assert.equal(b.turn.match.rerolls[0],b.rerolled?1:2);
  if(!b.turnover&&b.turn.activation){
   assert.equal(b.turn.activation.blockSpent,true);
   assert.equal(b.turn.activation.movementSpent,1);
  }
 }
 assert.equal(JSON.stringify(t),before);
});
test("sampled block actions belong to projected states",()=>{
 const t=turn(0),r=projectBlockAction(t,"d",options);
 const key=(b:{turn:ReturnType<typeof executeBlockAction>["turn"];turnover:boolean;rerolled:boolean})=>JSON.stringify([b.turn,b.turnover,b.rerolled]);
 const keys=new Set(r.branches.map(key));
 for(let seed=1;seed<=512;seed++)assert.ok(keys.has(key(executeBlockAction(t,"d",seed,options))),"seed "+seed);
});
test("crowd push projection preserves mass and sampled outcomes",()=>{
 const s:MatchState={...match,players:[player("a",0,24),player("d",1,25)]};
 const effect={attackerDown:false,defenderDown:false,push:true};
 const r=projectBlock(s,"a","d",effect,false,()=>true);
 assert.ok(Math.abs(r.branches.reduce((n,b)=>n+b.probability,0)+r.unresolvedProbability-1)<1e-10);
 for(const b of r.branches){
  assert.equal(b.match.players[1]!.position,null);
  assert.equal(b.match.players[0]!.position?.x,25);
 }
 const keys=new Set(r.branches.map(b=>JSON.stringify([b.match,b.turnover])));
 for(let seed=1;seed<=128;seed++){
  const b=applyBlock(s,"a","d",effect,seed,false,()=>true);
  assert.ok(keys.has(JSON.stringify([b.match,b.turnover])),"seed "+seed);
 }
});

const projectedRolls={dodge:false,sureFeet:false,sureHands:false};
test("projected rush and block share one team reroll",()=>{
 const t=turn(),before=JSON.stringify(t);
 const r=projectBlitzBlockWithRush(t,"d",projectedRolls,{...options,rushFacts:{...options.rushFacts,onBall:true}});
 assert.ok(Math.abs(r.branches.reduce((n,b)=>n+b.probability,0)+r.unresolvedProbability-1)<1e-10);
 assert.ok(r.branches.some(b=>b.blockExecuted&&b.rushState.teamRerollUsed));
 assert.ok(r.branches.some(b=>b.rerolled));
 for(const b of r.branches){
  assert.ok(!(b.rushState.teamRerollUsed&&b.rerolled));
  assert.equal(b.turn.match.rerolls[0],2-Number(b.rushState.teamRerollUsed)-Number(b.rerolled));
  if(!b.blockExecuted){assert.equal(b.turnover,true);assert.equal(b.turn.activation,null);}
 }
 assert.equal(JSON.stringify(t),before);
});
test("projected Sure Feet and blizzard preserve independent block retry",()=>{
 const r=projectBlitzBlockWithRush(turn(8,true),"d",{...projectedRolls,sureFeet:true},{...options,blizzard:true});
 assert.ok(Math.abs(r.branches.reduce((n,b)=>n+b.probability,0)+r.unresolvedProbability-1)<1e-10);
 assert.ok(r.branches.some(b=>b.blockExecuted&&!b.rushState.sureFeet&&b.rerolled));
 const failed=r.branches.filter(b=>!b.blockExecuted).reduce((n,b)=>n+b.probability,0);
 assert.ok(Math.abs(failed-1/9)<1e-10);
 for(const b of r.branches){
  assert.equal(b.rushState.teamRerollUsed,false);
  if(b.blockExecuted&&b.turn.activation)assert.equal(b.turn.activation.movementSpent,9);
 }
 assert.throws(()=>projectBlitzBlockWithRush(turn(8),"d",projectedRolls,options),/exhausted/);
 assert.throws(()=>projectBlitzBlockWithRush(turn(9,true),"d",projectedRolls,options),/exhausted/);
});

import {planPush} from "./push.js";
test("chain push projects deepest displacement first and follows into vacated square",()=>{
 const s:MatchState={...match,players:[...match.players,
  {...player("c",1,7),position:{x:7,y:6}},
  player("e",1,7),{...player("f",1,7),position:{x:7,y:8}}]};
 const effect={attackerDown:false,defenderDown:false,push:true};
 const steps=planPush(s,s.players[0]!.position!,"d");
 assert.equal(steps.length,2);
 assert.equal(steps[1]!.playerId,"d");
 const r=projectBlock(s,"a","d",effect,false,()=>true);
 assert.equal(r.unresolvedProbability,0);
 assert.equal(r.branches.length,1);
 assert.equal(r.branches[0]!.probability,1);
 const b=r.branches[0]!;
 for(const step of steps)assert.deepEqual(b.match.players.find(p=>p.id===step.playerId)!.position,step.to);
 assert.deepEqual(b.match.players[0]!.position,s.players[1]!.position);
 assert.deepEqual(b.match,applyBlock(s,"a","d",effect,1,false,()=>true).match);
});
test("Stand Firm on the selected chain target prevents displacement and follow",()=>{
 const players=[...match.players,{...player("c",1,7),position:{x:7,y:6},skills:["Stand Firm"]},player("e",1,7),{...player("f",1,7),position:{x:7,y:8},skills:["Stand Firm"]}];
 const s:MatchState={...match,players};
 const effect={attackerDown:false,defenderDown:false,push:true};
 assert.equal(planPush(s,s.players[0]!.position!,"d").length,0);
 const r=projectBlock(s,"a","d",effect,false,()=>{throw new Error("follow unavailable");});
 assert.equal(r.branches.length,1);
 assert.equal(r.branches[0]!.probability,1);
 assert.deepEqual(r.branches[0]!.match,s);
 assert.deepEqual(applyBlock(s,"a","d",effect,1).match,s);
});

test("sampled rush-assisted blitz outcomes belong to projection across weather and retry policies",()=>{
 const cases=[
  {t:turn(),initial:projectedRolls,opts:options},
  {t:turn(),initial:projectedRolls,opts:{...options,rushFacts:{...options.rushFacts,onBall:true}}},
  {t:turn(8,true),initial:{...projectedRolls,sureFeet:true},opts:{...options,blizzard:true,rain:true}}
 ];
 const key=(b:{turn:ReturnType<typeof executeBlitzBlockWithRush>["turn"];turnover:boolean;rerolled:boolean;blockExecuted:boolean},state:typeof projectedRolls & {teamRerolls:number;teamRerollUsed:boolean})=>
  JSON.stringify([b.turn,b.turnover,b.rerolled,b.blockExecuted,state.dodge,state.sureFeet,state.sureHands,state.teamRerolls,state.teamRerollUsed]);
 for(const {t,initial,opts} of cases){
  const r=projectBlitzBlockWithRush(t,"d",initial,opts);
  assert.ok(Math.abs(r.branches.reduce((n,b)=>n+b.probability,0)+r.unresolvedProbability-1)<1e-10);
  const keys=new Set(r.branches.map(b=>key(b,b.rushState)));
  for(let seed=1;seed<=512;seed++){
   const b=executeBlitzBlockWithRush(t,"d",{...initial,seed},opts);
   assert.ok(keys.has(key(b,b.rush.state)),"seed "+seed);
  }
 }
});

import {replayLuglBlockAction} from "./block-action.js";
import {enumerateLugl} from "./lugl-enumeration.js";
test("native one-die block retries negative effects once with shared stock",()=>{
 for(const stock of [0,2]){
  const m:MatchState={...match,rerolls:[stock,2],ball:{kind:"loose",position:{x:15,y:7}}};
  const t=beginActivation(beginTurn(m),"a","block");
  const r=enumerateLugl(draw=>replayLuglBlockAction(t,"d",projectedRolls,options,draw),0,4096);
  assert.equal(r.capped,false);
  const retry=r.outcomes.filter(o=>o.state.turn.match.rerolls[0]<stock).reduce((n,o)=>n+o.probability,0);
  assert.ok(Math.abs(retry-(stock?1/3:0))<1e-6);
  const turnover=r.outcomes.filter(o=>o.state.boundary.kind==="turnEnd").reduce((n,o)=>n+o.probability,0);
  assert.ok(Math.abs(turnover-(stock?1/9:1/3))<1e-6);
  for(const o of r.outcomes){
   assert.equal(o.state.turn.activation,null);
   assert.ok(o.state.turn.match.rerolls[0]>=Math.max(0,stock-1));
  }
 }
});

test("native standing push terminal state has one-third mass without retry",()=>{
 const m:MatchState={...match,rerolls:[0,2],ball:{kind:"loose",position:{x:15,y:7}}};
 const t=beginActivation(beginTurn(m),"a","block");
 const r=enumerateLugl(draw=>replayLuglBlockAction(t,"d",projectedRolls,{...options,follow:()=>true},draw),0,4096);
 const pushed=r.outcomes.filter(o=>{
  const s=o.state.turn.match,a=s.players[0]!,d=s.players[1]!;
  return a.position?.x===6&&a.position.y===7&&d.position?.x===7&&d.position.y===8&&a.posture==="standing"&&d.posture==="standing"&&s.ball.kind==="loose"&&s.ball.position.x===15&&s.ball.position.y===7&&o.state.boundary.kind==="continue";
 }).reduce((n,o)=>n+o.probability,0);
 assert.ok(Math.abs(pushed-1/3)<1e-6);
});

test("native defender injury terminal masses match classic AV8",()=>{
 const m:MatchState={...match,rerolls:[0,2],ball:{kind:"loose",position:{x:15,y:7}}};
 const t=beginActivation(beginTurn(m),"a","block");
 const r=enumerateLugl(draw=>replayLuglBlockAction(t,"d",projectedRolls,{...options,follow:()=>true},draw),0,4096);
 const expected=[0.5*26/36,0.5*10/36*21/36,0.5*10/36*9/36,0.5*10/36*6/36];
 const masses=[0,0,0,0];
 for(const o of r.outcomes){
  const d=o.state.turn.match.players[1]!;
  const k=d.availability==="ko"?2:d.availability==="cas"?3:d.posture==="stunned"?1:d.posture==="prone"?0:-1;
  if(k>=0)masses[k]!+=o.probability;
 }
 for(let i=0;i<4;i++)assert.ok(Math.abs(masses[i]!-expected[i]!)<1e-6,"injury category "+i);
});

test("native standing push retains defender possession at displaced square",()=>{
 const m:MatchState={...match,rerolls:[0,2]};
 const t=beginActivation(beginTurn(m),"a","block");
 const r=enumerateLugl(draw=>replayLuglBlockAction(t,"d",projectedRolls,{...options,follow:()=>true},draw),0.000001,65536);
 const retained=r.outcomes.filter(o=>{
  const s=o.state.turn.match,d=s.players[1]!;
  return d.posture==="standing"&&d.position?.x===7&&d.position.y===8&&s.ball.kind==="carried"&&s.ball.playerId==="d"&&o.state.boundary.kind==="continue";
 }).reduce((n,o)=>n+o.probability,0);
 assert.ok(Math.abs(retained-1/3)<1e-5);
});

test("native carrier knockdown releases ball and preserves total probability",()=>{
 const t=beginActivation(beginTurn({...match,rerolls:[0,2]}),"a","block");
 const r=enumerateLugl(draw=>replayLuglBlockAction(t,"d",projectedRolls,{...options,follow:()=>true},draw),0.000001,65536);
 assert.equal(r.capped,false);
 const down=r.outcomes.filter(o=>o.state.turn.match.players[1]!.posture!=="standing"||o.state.turn.match.players[1]!.position===null);
 assert.ok(Math.abs(down.reduce((n,o)=>n+o.probability,0)-0.5)<1e-5);
 for(const o of down){const b=o.state.turn.match.ball;assert.ok(b.kind!=="carried"||b.playerId!=="d");}
 assert.ok(Math.abs(r.outcomes.reduce((n,o)=>n+o.probability,0)-1)<1e-5);
 const masses=new Map<string,number>();
 const joint=new Map<string,number>();
 for(const o of r.outcomes){
  const b=o.state.turn.match.ball;
  const key=b.kind==="carried"?(b.playerId==="a"?"attacker":"defender"):b.kind==="loose"?"loose:"+ (b.position.y*26+b.position.x):b.kind;
  const playerKey=(p:Player)=> (p.availability==="ko"?"ko":p.availability==="cas"?"cas":p.posture)+":"+(p.position?p.position.y*26+p.position.x:"-");
  const s=o.state.turn.match;
  const k=[playerKey(s.players[0]!),playerKey(s.players[1]!),key,o.state.boundary.kind==="turnEnd"].join(";");
  joint.set(k,(joint.get(k)??0)+o.probability);
  masses.set(key,(masses.get(key)??0)+o.probability);
 }
 for(const [key,p] of [...masses].sort(([a],[b])=>a.localeCompare(b)))console.log("BALL|"+key+"|"+p.toFixed(12));
 for(const [key,p] of joint)console.log("JOINT|"+key+"|"+p.toFixed(12));

});

test("native empty approach blitz matches ordinary block physical outcomes",()=>{
 const m:MatchState={...match,rerolls:[0,2],ball:{kind:"loose",position:{x:15,y:7}}};
 const opts={...options,follow:()=>true};
 const run=(kind:"block"|"blitz")=>enumerateLugl(draw=>replayLuglBlockAction(beginActivation(beginTurn(m),"a",kind),"d",projectedRolls,opts,draw),0,4096);
 const a=run("block"),b=run("blitz");
 assert.equal(a.capped,false);assert.equal(b.capped,false);
 const masses=(r:typeof a)=>{
  const out=new Map<string,number>();
  for(const o of r.outcomes){
   const s=o.state.turn.match;
   const k=JSON.stringify([s.players.map(p=>[p.position,p.posture,p.availability]),s.ball,s.rerolls,o.state.boundary.kind]);
   out.set(k,(out.get(k)??0)+o.probability);
  }
  return out;
 };
 const x=masses(a),y=masses(b);
 assert.equal(x.size,y.size);
 for(const [k,p] of x)assert.ok(Math.abs(p-(y.get(k)??0))<1e-6,k);
 assert.ok(Math.abs(b.outcomes.filter(o=>o.state.boundary.kind==="turnEnd").reduce((n,o)=>n+o.probability,0)-1/3)<1e-6);
});

import {projectLuglBlitz} from "./block-action.js";
test("composed blitz approach preserves ordinary block distribution and rush failure",()=>{
 const m:MatchState={...match,rerolls:[0,2],players:[player("a",0,4),player("d",1,6)],ball:{kind:"loose",position:{x:15,y:7}}};
 const opts={...options,follow:()=>true};
 const move={facts:()=>options.rushFacts};
 for(const ma of [6,1]){
  const t=beginActivation(beginTurn({...m,players:m.players.map(p=>p.id==="a"?{...p,ma}:p)}),"a","blitz");
  const r=projectLuglBlitz(t,[{destination:{x:5,y:7}}],"d",projectedRolls,move,opts,0,4096);
  assert.equal(r.capped,false);
  assert.ok(Math.abs(r.outcomes.reduce((n,o)=>n+o.probability,0)-1)<1e-6);
  const failed=r.outcomes.filter(o=>!o.state.strike?.blockExecuted).reduce((n,o)=>n+o.probability,0);
  assert.ok(Math.abs(failed-(ma===1?1/6:0))<1e-6);
  const turnover=r.outcomes.filter(o=>o.state.strike?.boundary.kind==="turnEnd"||o.state.approach.last?.boundary.kind==="turnEnd").reduce((n,o)=>n+o.probability,0);
  assert.ok(Math.abs(turnover-(ma===1?1/6+5/6/3:1/3))<1e-6);
 }
});

test("composed blitz with marked approach stops on failed dodge",()=>{
 const m:MatchState={...match,rerolls:[0,2],players:[{...player("a",0,5),position:{x:5,y:6}},player("d",1,6)],ball:{kind:"loose",position:{x:15,y:7}}};
 const t=beginActivation(beginTurn(m),"a","blitz");
 const r=projectLuglBlitz(t,[{destination:{x:5,y:7}}],"d",projectedRolls,{facts:()=>options.rushFacts},{...options,follow:()=>true},0,4096);
 assert.equal(r.capped,false);
 const failed=r.outcomes.filter(o=>!o.state.strike?.blockExecuted).reduce((n,o)=>n+o.probability,0);
 assert.ok(Math.abs(failed-0.5)<1e-6);
 const turnover=r.outcomes.filter(o=>o.state.strike?.boundary.kind==="turnEnd"||o.state.approach.last?.boundary.kind==="turnEnd").reduce((n,o)=>n+o.probability,0);
 assert.ok(Math.abs(turnover-2/3)<1e-6);
});

test("composed rush and block share exactly one team retry",()=>{
 const m:MatchState={...match,players:[{...player("a",0,4),ma:1},player("d",1,6)],ball:{kind:"loose",position:{x:15,y:7}}};
 const t=beginActivation(beginTurn(m),"a","blitz");
 const r=projectLuglBlitz(t,[{destination:{x:5,y:7}}],"d",projectedRolls,{facts:()=>options.rushFacts},{...options,follow:()=>true,rushFacts:{...options.rushFacts,onBall:true}},0,4096);
 assert.equal(r.capped,false);
 const spent=r.outcomes.reduce((n,o)=>{
  const stock=(o.state.strike?.turn??o.state.approach.turn).match.rerolls[0];
  assert.ok(stock===1||stock===2);
  return n+(stock===1?o.probability:0);
 },0);
 assert.ok(Math.abs(spent-4/9)<1e-6);
 const turnover=r.outcomes.filter(o=>o.state.strike?.boundary.kind==="turnEnd"||o.state.approach.last?.boundary.kind==="turnEnd").reduce((n,o)=>n+o.probability,0);
 assert.ok(Math.abs(turnover-1/6)<1e-6);
 const joint=new Map<string,number>();
 for(const o of r.outcomes){
  const s=(o.state.strike?.turn??o.state.approach.turn).match;
  assert.deepEqual(s.ball,m.ball);
  const playerKey=(p:Player)=>(p.availability==="ko"?"ko":p.availability==="cas"?"cas":p.posture)+":"+(p.position?p.position.y*26+p.position.x:"-");
  const ended=o.state.strike?.boundary.kind==="turnEnd"||o.state.approach.last?.boundary.kind==="turnEnd";
  const k=[playerKey(s.players[0]!),playerKey(s.players[1]!),ended,s.rerolls[0]].join(";");
  joint.set(k,(joint.get(k)??0)+o.probability);
 }
 for(const [k,p] of joint)console.log("BLITZ|"+k+"|"+p.toFixed(12));
});

test("R4.5 block and blitz projection cost and terminal bias",()=>{
 const blockTurn=beginActivation(beginTurn({...match,rerolls:[0,2]}),"a","block");
 const blitzTurn=beginActivation(beginTurn({...match,players:[{...player("a",0,4),ma:1},player("d",1,6)],ball:{kind:"loose",position:{x:15,y:7}}}),"a","blitz");
 const opts={...options,follow:()=>true};
 const key=(s:MatchState,ended:boolean)=>JSON.stringify([s.players.map(p=>[p.position,p.posture,p.availability]),s.ball,s.rerolls,ended]);
 function measure<T>(label:string,run:(epsilon:number,cap:number)=>{outcomes:{state:T;probability:number}[];rawMass:number;capped:boolean},canonical:(s:T)=>string){
  const aggregate=(r:ReturnType<typeof run>)=>{
   const m=new Map<string,number>();
   for(const o of r.outcomes){const k=canonical(o.state);m.set(k,(m.get(k)??0)+o.probability);}
   return m;
  };
  const reference=run(0.000001,65536);
  assert.equal(reference.capped,false);
  const baseline=aggregate(reference);
  for(const [epsilon,cap] of [[0.01,512],[0.0001,4096],[0.000001,65536]] as const){
   let r=run(epsilon,cap);
   const times:number[]=[],heapDeltas:number[]=[];
   for(let i=0;i<5;i++){
    const heap=process.memoryUsage().heapUsed,start=performance.now();
    r=run(epsilon,cap);
    times.push(performance.now()-start);
    heapDeltas.push(process.memoryUsage().heapUsed-heap);
   }
   const masses=aggregate(r),keys=new Set([...baseline.keys(),...masses.keys()]);
   const tv=[...keys].reduce((n,k)=>n+Math.abs((baseline.get(k)??0)-(masses.get(k)??0)),0)/2;
   assert.ok(Number.isFinite(tv)&&tv>=0&&tv<=1+1e-9);
   assert.ok(Math.abs(r.outcomes.reduce((n,o)=>n+o.probability,0)-1)<1e-9);
   times.sort((a,b)=>a-b);
   console.log("R45 "+JSON.stringify({label,node:process.version,platform:process.platform,arch:process.arch,epsilon,cap,leaves:r.outcomes.length,referenceLeaves:reference.outcomes.length,capped:r.capped,rawMass:r.rawMass,referenceRawMass:reference.rawMass,tv,medianMs:times[2],minMs:times[0],maxMs:times[4],heapDeltas}));
  }
 }
 measure("carrier-block",(epsilon,cap)=>enumerateLugl(draw=>replayLuglBlockAction(blockTurn,"d",projectedRolls,opts,draw),epsilon,cap),s=>key(s.turn.match,s.boundary.kind==="turnEnd"));
 measure("rush-blitz",(epsilon,cap)=>projectLuglBlitz(blitzTurn,[{destination:{x:5,y:7}}],"d",projectedRolls,{facts:()=>options.rushFacts},{...opts,rushFacts:{...options.rushFacts,onBall:true}},epsilon,cap),s=>key((s.strike?.turn??s.approach.turn).match,s.strike?.boundary.kind==="turnEnd"||s.approach.last?.boundary.kind==="turnEnd"));
});
