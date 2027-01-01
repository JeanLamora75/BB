import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const [build,file]=process.argv.slice(2);
const load=name=>import(pathToFileURL(build+"/"+name+".js"));
const {beginTurn,beginActivation}=await load("activation");
const {replayLuglBlockAction}=await load("block-action");
const {replayDrefsanteStab}=await load("drefsante-special-physical");
const {blockEffect}=await load("block");
const {luglBlockDistribution}=await load("lugl-block-distribution");
const {drefsanteFollowFromState}=await load("block-transition");
const follow=drefsanteFollowFromState(()=>({
 bloodLustWithoutEligibleNeighbour:false,fromNextBall:true,toNextBall:true,lastTurn:false,fromIsNextBall:true,
 destinationNearBoard:false,lastTeamToPlay:false,defenderCanReachBall:true,defenderZones:0,
 otherOpponentPreventsMarking:false,fromTouchdownArea:false,defenderHasZone:true,preservesUsefulAssist:false,
 blitz:false,closerPredicate:false,allDefenderNeighboursFinished:false,enemyStrengths:[],enemyHasBlock:false,enemyHasTackle:false
}));
const options={surf:false,follow,nativeDefensePush:true,rushFacts:{onBall:false,nextBall:true,context:"ordinary",throwTeamMate:false}};
const initial={dodge:false,sureFeet:false,sureHands:false};
const faces={ATTACKER_DOWN:1,BOTH_DOWN:2,PUSHED:3,DEFENDER_STUMBLES:5,DEFENDER_DOWN:6};
const state=p=>[p.position?p.position.y*26+p.position.x:-1,p.posture,p.used];
const native=v=>{const [square,posture,used]=v.split(":");return [+square,posture==="OK"?"standing":posture==="KNOCKED_DOWN"?"prone":posture==="STUNNED"?"stunned":posture,used==="DONE"];};
const ball=s=>s.ball.kind==="loose"?s.ball.position.y*26+s.ball.position.x:s.ball.kind==="carried"?state(s.players.find(p=>p.id===s.ball.playerId))[0]:-1;
let count=0,passed=0;
for(const line of readFileSync(file,"utf8").split("\n")){
 if(!line.startsWith("D08_COMBAT_PHYSICAL|"))continue;
 const [,side,y,m,face,nativeFace,over,location,a,e,raw]=line.split("|"),mode=+m,activeSide=+side;
 const p=(id,team,x,skills)=>({id,side:team,position:{x,y:+y},posture:"standing",ma:6,st:3,ag:3,av:8,skills,used:false});
 const players=[p("a",activeSide,activeSide===0?10:15,mode===1||mode===4?["Block"]:mode===3?["Tackle"]:mode===5?["Stab"]:[]),
  p("e",1-activeSide,activeSide===0?11:14,mode===2||mode===3?["Dodge"]:mode===4?["Block"]:[])];
 const match={width:26,height:15,half:1,activeSide,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:"e"}};
 const t=beginActivation(beginTurn(match),"a","block");
 let i=0;
 const draw=pr=>{const n=i++;if(n===0&&mode===5)return +face+4>8?2:0;if(n===0){
  const wanted=blockEffect(faces[nativeFace],...players),dist=luglBlockDistribution(...players,1,true);
  const index=dist.findIndex(d=>JSON.stringify(d.effect)===JSON.stringify(wanted));
  assert.ok(index>=0,"native block face unavailable");return index;
 }
 // Native tied central carrier push consumes the second uniform draw (0.55).
 if(n===1&&+y===7&&mode!==5&&["PUSHED","DEFENDER_STUMBLES","DEFENDER_DOWN"].includes(nativeFace)&&pr.length===2)return 1;
 // Native fixture has low subsequent armour/injury rolls; D8 face 1
 // maps to north (LUGL row-major index 1).
 return pr.length===8?1:0;};
 const expected=[over==="true",+location,native(a),native(e)];
 const result=(mode===5?replayDrefsanteStab:replayLuglBlockAction)(t,"e",initial,options,draw);
 const actual=[result.boundary.kind==="turnEnd",ball(result.turn.match),...result.turn.match.players.map(state)];
 count++;if(JSON.stringify(actual)===JSON.stringify(expected))passed++;else console.log("D08_COMBAT_PHYSICAL_DIFF",JSON.stringify({side,y,mode,face,nativeFace,expected,actual,raw}));
}
console.log("D08_COMBAT_PHYSICAL_COMPARISON",JSON.stringify({passed,count}));
assert.equal(count,216);
assert.equal(passed,count,"native combat physical state mismatch");
