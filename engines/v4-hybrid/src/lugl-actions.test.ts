import {test} from "node:test";
import assert from "node:assert/strict";
import type {MatchState,Player,Position,Ball} from "./state.js";
import type {TurnState} from "./activation.js";
import type {ReachNode} from "./reach.js";
import {ReachCache} from "./reach-cache.js";
import {generateLuglCandidates,luglLocalBlocks,selectLuglMoveNodes,luglPassBand,luglCanPass,selectLuglPassOrigin,luglSignedBlockDice,type MacroCandidate} from "./lugl-actions.js";
import {DrefsanteDecisionExclusions,drefsanteLocalBlockOpportunities,filterDrefsanteCandidates} from "./drefsante-action-availability.js";
const q=(x:number,y:number):Position=>({x,y});
const p=(id:string,side:0|1,x:number,y:number,other:Partial<Player>={}):Player=>({id,side,position:q(x,y),posture:"standing",ma:3,st:3,ag:3,av:8,used:false,skills:[],...other});
const turn=(players:Player[],ball:Ball={kind:"offPitch"}):TurnState=>({match:{width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players,ball},resources:{blitz:true,pass:true,handoff:true,foul:true},activation:null});
const byKind=(a:readonly MacroCandidate[],kind:string)=>a.filter(c=>c.action.kind===kind);
const fake=(origin:Position,entries:[Position,number,number][])=>{
 const root:ReachNode={position:origin,steps:0,probability:1,previous:null};
 const nodes=entries.map(([position,probability,steps])=>({position,probability:Math.fround(probability),steps,previous:root}));
 return {origin:root,destinations:new Map(nodes.map(n=>[n.position.y*26+n.position.x,n]))};
};
test("native move selection uses last row-major maxima; loose ball below 5% remains eligible",()=>{
 const actor=p("a",0,6,6),ball=q(8,7);
 const {match}=turn([actor],{kind:"loose",position:ball});
 const r=fake(actor.position!,[[q(9,8),1,3],[ball,.03,3],[q(9,5),1,3],[q(4,7),1,2],[q(10,9),.05,4]]);
 const nodes=selectLuglMoveNodes(match,actor,r);
 assert.deepEqual(nodes.map(n=>n.position),[ball,q(9,8),q(4,7)]);
});
test("carrier goal, progress, safety and support are retained at native thresholds",()=>{
 const actor=p("a",0,19,7),mate=p("b",0,21,6),enemy=p("e",1,22,8);
 const {match}=turn([actor,mate,enemy],{kind:"carried",playerId:"a"});
 const r=fake(actor.position!,[[q(25,4),.65,6],[q(25,5),.7,6],[q(24,7),.7,5],[q(23,7),.99,4],[q(20,7),1,1]]);
 assert.deepEqual(selectLuglMoveNodes(match,actor,r).map(n=>n.position),[q(25,5),q(23,7),q(20,7)]);
});
test("block generation is local, respects used, standing and side; blocks require no Reach",()=>{
 const actor=p("a",0,7,5),t=turn([actor,p("e",1,6,4),p("e2",1,8,6),p("down",1,7,4,{posture:"prone"}),p("mate",0,8,5)]);
 assert.deepEqual(luglLocalBlocks(t.match,actor).map(c=>c.action),[
 {kind:"block",playerId:"a",targetId:"e"},{kind:"block",playerId:"a",targetId:"e2"}]);
 assert.equal(luglLocalBlocks(t.match,{...actor,used:true}).length,0);
 assert.equal(luglLocalBlocks(t.match,{...actor,posture:"prone"}).length,0);
});
test("native blitz ranking retains two attackers per target; excludes adjacent and unused resource",()=>{
 const t=turn([p("a",0,4,5),p("b",0,5,3),p("c",0,6,7),p("d",0,6,5),p("e",1,7,5)]);
 const reduced=generateLuglCandidates(t),all=generateLuglCandidates(t,{mode:"all"});
 const blitz=byKind(reduced,"blitz");
 assert.equal(blitz.length,2);
 assert.ok(all.length>reduced.length);
 assert.ok(blitz.every(c=>c.action.kind==="blitz"&&c.action.playerId!=="d"));
 assert.equal(byKind(generateLuglCandidates({...t,resources:{...t.resources,blitz:false}}),"blitz").length,0);
});
test("native signed block dice include Guard and exclude distracted markers",()=>{
 const a=p("a",0,5,5),d=p("d",1,7,5),h=p("h",0,7,4),marker=p("m",1,8,3,{distracted:true});
 const s=turn([a,d,h,marker]).match;
 assert.equal(luglSignedBlockDice(s,a,q(6,5),d),2);
 assert.equal(luglSignedBlockDice({...s,players:[a,d,h,{...marker,distracted:false}]},a,q(6,5),d),1);
 assert.equal(luglSignedBlockDice({...s,players:[a,d,{...h,skills:["Guard"]},{...marker,distracted:false}]},a,q(6,5),d),2);
});
test("native blitz rush reserves a step and multiplies by native f32 rush",()=>{
 const a=p("a",0,3,5,{ma:1}),e=p("e",1,6,5),t=turn([a,e]);
 const b=byKind(generateLuglCandidates(t),"blitz")[0]!;
 assert.equal(b.action.kind,"blitz");
 if(b.action.kind!=="blitz")throw Error("expected blitz");
 assert.equal(b.action.path.length,2);
 assert.equal(b.pMove,Math.fround(Math.fround(5/6)*Math.fround(5/6)));
});
test("pass ruler boundaries, snow, and native pass origin ranking",()=>{
 assert.equal(luglPassBand(q(0,0),q(3,1)),0);
 assert.equal(luglPassBand(q(0,0),q(6,6)),2);
 assert.equal(luglPassBand(q(0,0),q(13,2)),undefined);
 assert.equal(luglCanPass(q(0,0),q(7,0),true),false);
 const a=p("a",0,6,5),r=p("r",0,12,5),t=turn([a,r],{kind:"carried",playerId:"a"});
 const reach=fake(a.position!,[[q(10,4),.8001,4],[q(10,3),.8009,4],[q(11,5),.59,5],[q(7,5),1,1]]);
 assert.deepEqual(selectLuglPassOrigin(t.match,a,reach,r.position!)?.position,q(10,3));
});
test("direct and mobile passes plus direct handoff; spent resources remove only their actions",()=>{
 const t=turn([p("a",0,7,5),p("b",0,8,5),p("c",0,13,5)],{kind:"carried",playerId:"a"});
 const r=generateLuglCandidates(t),passes=byKind(r,"pass"),hands=byKind(r,"handoff");
 assert.equal(passes.length,4);assert.equal(hands.length,2);
 assert.ok(hands.some(c=>c.action.kind==="handoff"&&c.action.targetId==="b"&&c.action.path.length===0));
 assert.ok(hands.some(c=>c.action.kind==="handoff"&&c.action.targetId==="c"&&c.action.path.length>0));
 assert.equal(byKind(generateLuglCandidates({...t,resources:{...t.resources,pass:false,handoff:false}}),"pass").length,0);
 assert.equal(byKind(generateLuglCandidates({...t,resources:{...t.resources,pass:false,handoff:false}}),"handoff").length,0);
});
test("native both modes are deterministic, no duplicate macro actions, cached snapshot not mutated",()=>{
 const t=turn([p("a",0,7,5),p("b",0,8,5),p("c",0,13,5),p("d",1,9,7)],{kind:"carried",playerId:"a"});
 const original=JSON.stringify(t),cache=new ReachCache();
 for(const mode of ["all","reduced"] as const){
  const actions=generateLuglCandidates(t,{mode},cache);
  assert.deepEqual(actions,generateLuglCandidates(t,{mode},cache));
  assert.equal(new Set(actions.map(x=>JSON.stringify(x.action))).size,actions.length);
  assert.equal(actions[0]!.action.kind,"endTurn");
  for(const c of actions)assert.ok(c.pMove>0&&c.pMove<=1);
 }
 assert.equal(JSON.stringify(t),original);
 assert.throws(()=>generateLuglCandidates({...t,activation:{kind:"move",playerId:"a",movementSpent:0}}),/boundary/);
});
test("Drefsante decision exclusions are role-specific and explicit; no implicit persistence",()=>{
 const t=turn([p("a",0,7,5),p("b",0,8,5),p("e",1,7,6)],{kind:"carried",playerId:"a"});
 const exclusions=new DrefsanteDecisionExclusions(),actions=generateLuglCandidates(t);
 exclusions.exclude(t.match.players[0]!,{block:true});exclusions.exclude(t.match.players[1]!,{receive:true});
 const filtered=filterDrefsanteCandidates(actions,exclusions);
 assert.deepEqual(filtered.map(c=>c.action.kind),["endTurn","block"]);
 exclusions.release("a");
 assert.ok(filterDrefsanteCandidates(actions,exclusions).some(c=>c.action.kind==="pass"&&c.action.targetId==="b"));
 exclusions.clear();
 assert.deepEqual(filterDrefsanteCandidates(actions,exclusions),actions);
 assert.equal(new DrefsanteDecisionExclusions().allows("a","move"),true);
});
test("Drefsante availability includes Jump Up, filters target skill phase and started players",()=>{
 const t=turn([p("a",0,7,5,{posture:"prone",skills:["Jump Up"]}),p("b",0,8,6),p("c",0,8,4,{posture:"prone"}),p("e",1,8,5)]);
 const exclusions=new DrefsanteDecisionExclusions();exclusions.exclude(t.match.players[0]!,{block:true});exclusions.exclude(t.match.players[1]!);
 assert.deepEqual(drefsanteLocalBlockOpportunities(t,{phase:"play",exclusions,targetIds:new Set(["e"])}),[{playerId:"a",targetId:"e",requiresJumpUp:true}]);
 assert.deepEqual(drefsanteLocalBlockOpportunities(t,{phase:"blitzStarting",exclusions,startedPlayerIds:new Set(["a"])}),[]);
 assert.deepEqual(drefsanteLocalBlockOpportunities(t,{phase:"other"}),[]);
});

import {generateHybridCandidates} from "./lugl-actions.js";
test("decision exclusions act before two-blitzer reduction; reserved actors do not generate Reach",()=>{
 const t=turn([p("a",0,4,5),p("b",0,5,3),p("c",0,6,7),p("e",1,7,5)]);
 const native=byKind(generateLuglCandidates(t),"blitz");
 assert.equal(native.length,2);
 const removed=native[0]!.action;
 if(removed.kind!=="blitz")throw Error("expected blitz");
 const reservations=new DrefsanteDecisionExclusions();reservations.exclude(t.match.players.find(p=>p.id===removed.playerId)!);
 class CountingCache extends ReachCache{
  readonly queried:string[]=[];
  override lugl(s:MatchState,id:string){this.queried.push(id);return super.lugl(s,id);}
 }
 const cache=new CountingCache();
 const hybrid=byKind(generateHybridCandidates(t,{allows:(id,role)=>reservations.allows(id,role),shortBlitzAlternatives:true},{},cache),"blitz");
 assert.equal(hybrid.length,2);
 assert.ok(hybrid.every(c=>c.action.kind==="blitz"&&c.action.playerId!==removed.playerId));
 assert.ok(!cache.queried.includes(removed.playerId));
});
test("Drefsante shorter approach only called when native path reaches target adjacency without hit cost",()=>{
 const a=p("a",0,3,5,{ma:2}),e=p("e",1,6,5),t=turn([a,e]);
 const origin:ReachNode={position:a.position!,steps:0,probability:1,previous:null};
 const step=(previous:ReachNode,x:number,y:number,probability=1):ReachNode=>({position:q(x,y),previous,steps:previous.steps+1,probability});
 const short=step(step(origin,4,5),5,5,.9);
 const long=step(step(step(step(origin,2,4),3,3),4,4),5,5);
 class FixtureCache extends ReachCache{
  calls=0;
  override lugl(){return {origin,destinations:new Map([[5*26+5,long]])};}
  override drefsante(){this.calls++;return {origin,alternatives:new Map([[5*26+5,[short,long]]]),bestPaths:new Map([[5*26+5,long]]),stationary:true};}
 }
 const cache=new FixtureCache(),policy={allows:()=>true,shortBlitzAlternatives:true};
 assert.equal(byKind(generateLuglCandidates(t,{},cache),"blitz").length,0);
 assert.equal(cache.calls,0);
 const b=byKind(generateHybridCandidates(t,policy,{},cache),"blitz");
 assert.equal(cache.calls,1);assert.equal(b.length,1);assert.equal(b[0]!.pathSource,"drefsante-short");
 assert.equal(b[0]!.action.kind,"blitz");
 if(b[0]!.action.kind!=="blitz")throw Error("expected blitz");
 assert.equal(b[0]!.action.path.length,2);
});
test("generated macro path geometry, reserved blitz cost and receiver eligibility are structurally legal",()=>{
 const players=[p("a",0,7,5,{ma:5}),p("b",0,8,5),p("c",0,12,5,{used:true}),p("down",0,6,6,{posture:"prone",ma:4}),p("e",1,9,7),p("proneEnemy",1,7,6,{posture:"prone"})];
 const t=turn(players,{kind:"carried",playerId:"a"});
 const distance=(a:Position,b:Position)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
 for(const mode of ["reduced","all"] as const)for(const {action:a} of generateLuglCandidates(t,{mode})){
  if(a.kind==="endTurn")continue;
  const actor=players.find(p=>p.id===a.playerId)!;
  assert.equal(actor.side,t.match.activeSide);assert.equal(actor.used,false);
  let pos=actor.position!,cost=actor.posture==="prone"?3:0;
  if("path" in a)for(const step of a.path){
   assert.equal(distance(pos,step.destination),1);
   assert.ok(!players.some(p=>p.position&&distance(p.position,step.destination)===0));
   assert.ok(step.destination.x>=0&&step.destination.x<t.match.width&&step.destination.y>=0&&step.destination.y<t.match.height);
   cost+=step.movementCost;pos=step.destination;
  }
  if(a.kind==="blitz")cost++;
  assert.ok(cost<=actor.ma+(actor.skills.includes("Sprint")?3:2));
  if(a.kind==="move")continue;
  if(a.kind==="foul"||a.kind==="throwBomb"||a.kind==="throwPlayer")throw new Error("ordinary LUGL generator returned a specialized Drefsante action");
  const target=players.find(p=>p.id===a.targetId)!;
  assert.equal(target.posture,"standing");
  if(a.kind==="block"||a.kind==="jumpUpBlock"||a.kind==="blitz"){assert.notEqual(target.side,actor.side);assert.equal(distance(pos,target.position!),1);}
  else{
   assert.equal(target.side,actor.side);assert.equal(actor.id,"a");
   if(a.kind==="handoff")assert.equal(distance(pos,target.position!),1);
   else assert.equal(luglCanPass(pos,target.position!),true);
  }
 }
});
test("ordinary blitz shares native block exception; movement stays reserved",()=>{
 const a=p("a",0,3,5,{ma:5}),e=p("e",1,7,5),t=turn([a,e]);
 const reservations=new DrefsanteDecisionExclusions();reservations.exclude(a,{block:true});
 const hybrid=generateHybridCandidates(t,{allows:(id,role)=>reservations.allows(id,role),shortBlitzAlternatives:true});
 assert.equal(byKind(hybrid,"move").length,0);
 assert.equal(byKind(hybrid,"blitz").length,1);
 assert.deepEqual(filterDrefsanteCandidates(hybrid,reservations),hybrid);
});
test("hybrid exposes Jump Up as a distinct unexecuted macro and excludes Ball and Chain from ordinary blocks",()=>{
 const a=p("a",0,7,5,{posture:"prone",skills:["Jump Up"]}),
 b=p("b",0,9,5,{skills:["Ball and Chain"]}),e=p("e",1,8,5),t=turn([a,b,e]);
 const hybrid=generateHybridCandidates(t,{allows:()=>true,shortBlitzAlternatives:true});
 assert.deepEqual(byKind(hybrid,"jumpUpBlock"),[{action:{kind:"jumpUpBlock",playerId:"a",targetId:"e"},pMove:1}]);
 assert.ok(!hybrid.some(c=>c.action.kind==="block"&&c.action.playerId==="b"));
 assert.equal(byKind(generateLuglCandidates(t),"jumpUpBlock").length,0);
 assert.equal(byKind(generateHybridCandidates(t,{allows:()=>false,shortBlitzAlternatives:true}),"jumpUpBlock").length,0);
});
