import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const {ReachCache}=await import(pathToFileURL(process.argv[2]+"/reach-cache.js"));
let rows=0,destinations=0,specialRows=0,specialDestinations=0;
const close=(a,b)=>Math.abs(a-b)<1e-8;
const specialFailures=[];
for(const line of readFileSync(process.argv[3],"utf8").trim().split("\n")){
 if(line.startsWith("SPECIAL|")){
  specialRows++;
  try {
  const [,xs,ys,skill,layoutS,spentS,rollDone,blizzard,mode,raw]=line.split("|");
  const x=Number(xs),y=Number(ys),layout=Number(layoutS),spent=Number(spentS),dx=x<13?1:-1;
  const players=[{id:"a",side:0,position:{x,y},posture:"standing",ma:2,st:3,ag:3,av:8,skills:skill.split(",").map(s=>s==="SureFeet"?"Sure Feet":s==="BallAndChain"?"Ball and Chain":s==="BloodLust"?"Blood Lust":s),used:false}];
  if(layout>0)players.push({id:"b",side:layout===5?1:0,position:{x:x+dx,y},posture:layout===2?"prone":layout===3?"stunned":"standing",ma:3,st:3,ag:3,av:8,skills:[],used:false,rosterType:[1,2,3,5,7].includes(layout)?"Thrall":"Lineman"});
  const match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players,ball:[6,7].includes(layout)?{kind:"carried",playerId:"b"}:{kind:"offPitch"}};
  const options={nativeMovement:{phase:mode,movementSpent:spent,remainingGfi:2,notStarted:spent===0,inOppositeTackleZone:false},bloodLustRollDone:rollDone==="true",blizzard:blizzard==="true"};
  const cache=new ReachCache();
  assert.equal(cache.isNativeReachCalculated(match,"a",options),false,line);
  const first=cache.getPathsToGoToSquare(match,"a",{x,y},options);
  assert.equal(cache.isNativeReachCalculated(match,"a",options),true,line);
  assert.equal(cache.getPathsToGoToSquare(match,"a",{x,y},options),first,line);
  const actual=cache.getPossibleMoves(match,"a",options);
  const expected=raw?raw.split(",").map(e=>{const [id,c,p]=e.split(":").map(Number);return {caseId:id,cost:c,probability:p};}):[];
  assert.deepEqual(actual.map(a=>a.caseId),expected.map(e=>e.caseId),line);
  for(let i=0;i<expected.length;i++){
   const a=actual[i],e=expected[i],q={x:e.caseId%26,y:Math.floor(e.caseId/26)};
   assert.equal(a.cost,e.cost,line);assert.ok(close(a.probability,e.probability),line+" actual "+JSON.stringify(a));
   assert.ok(cache.getPathsToGoToSquare(match,"a",q,options).best,line);
   specialDestinations++;
  }
  }catch(e){specialFailures.push(String(e.message));}
  continue;
 }
 if(!line.startsWith("D14|"))continue;
 const [,xs,ys,maS,layoutS,posture,mode,rooted,done,gfi,spent,own,other,same,stationary,bReady,raw]=line.split("|");
 const [x,y,ma,layout]=[xs,ys,maS,layoutS].map(Number),dx=x<13?1:-1,dy=y<7?1:-1,bx=x<13?25:0,by=y<7?14:0;
 const players=[];
 const add=(id,x,y,ma,posture="standing",used=false,rooted=false)=>players.push({id,side:0,position:{x,y},posture,ma,st:3,ag:3,av:8,skills:[],used,rooted});
 add("a",x,y,ma,posture,done==="true",rooted==="true");add("b",bx,by,1);
 if(layout===1)add("c",x+dx,y+dy,3);
 if(layout===2)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  if((i||j)&&x+i>=0&&x+i<26&&y+j>=0&&y+j<15)add("c"+players.length,x+i,y+j,3);
 }
 if(layout===3)for(let i=1;i<=3;i++)for(let j=-2;j<=2;j++){
  if(j===0&&i!==2)continue;const xx=x+i*dx,yy=y+j;
  if(xx>=0&&xx<26&&yy>=0&&yy<15)add("d"+players.length,xx,yy,3);
 }
 const match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"offPitch"}};
 const options={nativeMovement:{phase:mode,movementSpent:Number(spent),remainingGfi:Number(gfi),notStarted:true,inOppositeTackleZone:false}};
 const cache=new ReachCache(),origin={x,y},target={x:bx,y:by};
 assert.equal(cache.isNativeReachCalculated(match,"a",options),false,line);
 assert.equal(cache.isNativeReachCalculated(match,"b"),false,line);
 if(done==="true"){assert.deepEqual(cache.getPossibleMoves(match,"a",options),[]);assert.equal(cache.isNativeReachCalculated(match,"a",options),false);}
 const invalid=cache.getPathsToGoToSquare(match,"a",{x:-1,y:0},options);
 assert.equal(invalid.paths.length,0,line);
 assert.notEqual(cache.getPathsToGoToSquare(match,"a",{x:-1,y:0},options),invalid,line);
 assert.equal(cache.isNativeReachCalculated(match,"a",options),true,line);
 const first=cache.getPathsToGoToSquare(match,"a",target,options);
 assert.equal(cache.isNativeReachCalculated(match,"a",options),own==="true",line);
 assert.equal(cache.isNativeReachCalculated(match,"b"),other==="true",line);
 assert.equal(cache.getPathsToGoToSquare(match,"a",target,options)===first,same==="true",line);
 const originPaths=cache.getPathsToGoToSquare(match,"a",origin,options);
 assert.equal(originPaths.paths.length>0,stationary==="true",line);
 const expect=raw?raw.split(",").map(e=>{const [id,c,p]=e.split(":").map(Number);return {caseId:id,cost:c,probability:p};}):[];
 const actual=cache.getPossibleMoves(match,"a",options);
 assert.deepEqual(actual.map(e=>e.caseId),expect.map(e=>e.caseId),line);
 for(let i=0;i<expect.length;i++){
  const a=actual[i],e=expect[i];assert.equal(a.cost,e.cost,line);assert.ok(Math.abs(a.probability-e.probability)<1e-8,line);
  const q={x:e.caseId%26,y:Math.floor(e.caseId/26)};
  const result=cache.getPathsToGoToSquare(match,"a",q,options);
  assert.ok(result.best&&result.paths.length,line);
  assert.equal(cache.getPathsToGoToSquare(match,"a",q,options),result,line);
  destinations++;
 }
 cache.getPathsToGoToSquare(match,"b",origin);
 assert.equal(cache.isNativeReachCalculated(match,"b"),bReady==="true",line);
 assert.equal(cache.getPathsToGoToSquare(match,"a",target,options),first,line);
 // A fresh cache queried in reverse order must reach the same fixed point.
 if(layout===3){
  const fresh=new ReachCache();
  for(const e of [...expect].reverse()){
   const q={x:e.caseId%26,y:Math.floor(e.caseId/26)};
   const result=fresh.getPathsToGoToSquare(match,"a",q,options);
   assert.ok(result.best,line);assert.equal(Math.max(1,result.best.steps),e.cost,line);assert.ok(close(result.best.probability,e.probability),line);
  }
  assert.deepEqual(fresh.getPossibleMoves(match,"a",options),actual,line);
 }
 rows++;
}
assert.equal(rows,51);
assert.equal(specialRows,3*(3*3*2*3+8*2*2));
if(specialFailures.length){console.log("D14 special failures:",specialFailures.length);for(const failure of specialFailures.slice(0,20))console.error(failure);assert.equal(specialFailures.length,0); }
console.log("D14 lazy scenarios:",rows,"; native destination entries:",destinations,"; special scenarios:",specialRows,"; special destination entries:",specialDestinations);
