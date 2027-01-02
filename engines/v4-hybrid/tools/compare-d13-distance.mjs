import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const {nativeDistanceCache,nativePlayerMovementBudget,nativeCanPlayerReach}=await import(pathToFileURL(process.argv[2]+"/drefsante-distance.js"));
const {calculateReachAlternatives}=await import(pathToFileURL(process.argv[2]+"/reach.js"));
const boards=new Map();
function board(x,y,layout){
 const key=[x,y,layout].join(":");
 if(boards.has(key))return boards.get(key);
 const dx=x<13?1:-1,dy=y<7?1:-1;
 const players=[];
 const add=(id,side,x,y,posture="standing")=>players.push({id,side,position:{x,y},posture,ma:6,st:3,ag:3,av:8,skills:[],used:false});
 add("a",0,x,y);
 if(layout===1||layout===3)add("b",1,x+dx,y+dy,"prone");
 if(layout===4)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  if((i||j)&&x+i>=0&&x+i<26&&y+j>=0&&y+j<15)add("b"+players.length,1,x+i,y+j);
 }
 const ball=layout===2||layout===3?{kind:"loose",position:{x:x+2*dx,y:y+2*dy}}:{kind:"offPitch"};
 const match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players,ball};
 const cache=nativeDistanceCache(match);
 assert.equal(nativeDistanceCache(match),cache);
 boards.set(key,{match,cache});
 return boards.get(key);
}
let n=0,m=0,falsePos=0;
for(const line of readFileSync(process.argv[3],"utf8").trim().split("\n")){
 if(line.startsWith("FALSEPOS|")){
  const [,xs,ys,txs,tys,geometry,legal]=line.split("|");
  const [x,y,tx,ty]=[xs,ys,txs,tys].map(Number),{match,cache}=board(x,y,4);
  assert.equal(cache.canReach({x,y},{x:tx,y:ty},6,false),geometry==="true",line);
  assert.equal(calculateReachAlternatives(match,match.players[0]).alternatives.has(ty*26+tx),legal==="true",line);
  falsePos++;continue;
 }
 if(line.startsWith("MOBILITY|")){
  const [,posture,move,skill,rooted,ma,spent,gfi,phase,marked,d,budget,expected]=line.split("|");
  const player={id:"a",side:0,position:{x:12,y:7},posture,ma:Number(ma),st:3,ag:3,av:8,skills:skill==="-"?[]:[skill],used:move==="DONE",rooted:rooted==="true"};
  const match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players:[player],ball:{kind:"offPitch"}};
  const context={phase,movementSpent:Number(spent),remainingGfi:Number(gfi),notStarted:move==="NOT_DONE",inOppositeTackleZone:marked==="true"};
  assert.equal(nativePlayerMovementBudget(player,context),Number(budget),line);
  assert.equal(nativeCanPlayerReach(match,player,{x:12-Number(d),y:7},false,context),expected==="true",line);
  m++;continue;
 }
 if(!line.startsWith("ORACLE|"))continue;
 const [,xs,ys,ls,txs,tys,bs,ds,dist,reverse,budget,reach,ordinary,pb,pr]=line.split("|");
 const [x,y,layout,tx,ty]=[xs,ys,ls,txs,tys].map(Number),ball=bs==="true",diagonal=ds==="true";
 const {cache}=board(x,y,layout),from={x,y},to={x:tx,y:ty};
 assert.equal(cache.distance(from,to,ball,diagonal),Number(dist),line);
 assert.equal(cache.distance(to,from,ball,diagonal),Number(reverse),line);
 assert.equal(cache.canReach(from,to,Number(budget),ball,!diagonal),reach==="true",line);
 assert.equal(cache.canReach(from,to,Number(budget),ball),ordinary==="true",line);
 assert.equal(cache.canPlayerReach(from,to,Number(pb),ball),pr==="true",line);
 n++;
}
assert.equal(n,3*5*26*15*4);
for(const {match,cache} of boards.values()){
 if(match.players.length<4)continue;
 const from=match.players[0].position;
 const to={x:from.x<13?from.x+2:from.x-2,y:from.y};
 assert.equal(cache.canReach(from,to,6,false),true);
 assert.equal(calculateReachAlternatives(match,match.players[0]).alternatives.has(to.y*26+to.x),false);
 // Blocked destinations and an enclosing wall are geometric false positives.
 assert.equal(cache.canPlayerReach(from,from,0,false),false);
 assert.equal(cache.canReach(from,from,0,false),true);
}
assert.equal(m,3*3*3*2*3*2*2*10+3*2*2*3*10);
assert.equal(falsePos,3);
console.log("D13 native rows:",n,"; five comparisons per row; mobility rows:",m,"; two comparisons per row; native false positives:",falsePos);
