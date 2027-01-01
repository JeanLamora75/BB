import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const [build,file]=process.argv.slice(2);
const load=name=>import(pathToFileURL(build+"/"+name+".js"));
const {beginTurn}=await load("activation");
const {replayDrefsanteThrowPlayer}=await load("drefsante-throw-physical");
const facts=()=>({onBall:false,nextBall:false,context:"ordinary",throwTeamMate:true});
const options={facts,rushFacts:facts(),surf:true,follow:()=>true};
const state=p=>[p.position?p.position.y*26+p.position.x:-1,p.position?p.posture:p.availability==="ko"?"ko":p.availability==="reserve"?"reserve":"cas",p.used];
const native=v=>{const [square,posture,used]=v.split(":");return [+square,posture==="OK"?(+square===-1?"reserve":"standing"):posture==="KNOCKED_DOWN"?"prone":posture==="STUNNED"?(+square===-1?"reserve":"stunned"):posture==="KO"?"ko":posture==="RESERVE"?"reserve":"cas",used==="DONE"];};
const ball=s=>s.ball.kind==="loose"?s.ball.position.y*26+s.ball.position.x:s.ball.kind==="carried"?state(s.players.find(p=>p.id===s.ball.playerId))[0]:-1;
let count=0,passed=0;
for(const line of readFileSync(file,"utf8").split("\n")){
 if(!line.startsWith("D08_THROW_PHYSICAL|"))continue;
 const [,m,seed,over,location,a,ammo,e,extra,raw]=line.split("|"),mode=+m,draws=JSON.parse(raw);
 const x=mode===4?2:10,y=mode===4?1:7,tx=mode===4?0:13,ty=mode===4?0:7;
 const skills=mode===1?["ThrowTeamMate","AlwaysHungry"]:mode===5?["ThrowTeamMate","BoneHead"]:mode===6?["ThrowTeamMate","ReallyStupid"]:mode===7?["ThrowTeamMate","Pass"]:["ThrowTeamMate"];
 const p=(id,side,x,y,st,skills=[],used=false)=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used});
 const players=[p("a",0,x,y,5,skills),p("ammo",0,x,y+1,2,["RightStuff"],mode===3),p("e",1,mode===4?1:tx,ty,3)];
 if(mode===2||mode===3)players.push(p(mode===2?"friend":"screen",mode===2?0:1,tx+1,ty,3));
 const match={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:mode===2?"ammo":"e"}};
 const t=beginTurn(match); if(mode===3)t.match=match;
 let i=0;
 const rawDraw=()=>{if(i===draws.length)throw Error("native draw prefix exhausted");return draws[i++];};
 const draw=pr=>{if(pr.length===11)return Math.floor(rawDraw()*6)+Math.floor(rawDraw()*6);if(pr.length===48)return Math.floor(rawDraw()*6)*8+Math.floor(rawDraw()*8);let v=rawDraw();let acc=0;for(let j=0;j<pr.length;j++){acc+=pr[j];if(v<acc)return j;}return pr.length-1;};
 const expected=[over==="true",+location,...[a,ammo,e,...(extra==="-"?[]:[extra])].map(native)];
 count++;
 try{
  const result=replayDrefsanteThrowPlayer(t,{kind:"throwPlayer",playerId:"a",ammoId:"ammo",target:{x:tx,y:ty},path:[]},options,draw);
  const actual=[result.boundary?.kind==="turnEnd",ball(result.turn.match),...result.turn.match.players.map(state)];
  if(JSON.stringify(actual)===JSON.stringify(expected))passed++;else console.log("D08_THROW_PHYSICAL_DIFF",JSON.stringify({mode,seed,expected,actual,usedDraws:i,nativeDraws:draws.length}));
 }catch(error){console.log("D08_THROW_PHYSICAL_DIFF",JSON.stringify({mode,seed,error:String(error),usedDraws:i,nativeDraws:draws.length}));}
}
console.log("D08_THROW_PHYSICAL_COMPARISON",JSON.stringify({passed,count}));
assert.equal(count,128);
assert.equal(passed,count,"native teammate throw physical state mismatch");
