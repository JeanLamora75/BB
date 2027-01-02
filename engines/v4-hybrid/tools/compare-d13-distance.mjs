import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const {nativeDistanceCache}=await import(pathToFileURL(process.argv[2]+"/drefsante-distance.js"));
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
let n=0;
for(const line of readFileSync(process.argv[3],"utf8").trim().split("\n")){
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
 // Blocked destinations and an enclosing wall are geometric false positives.
 assert.equal(cache.canPlayerReach(from,from,0,false),false);
 assert.equal(cache.canReach(from,from,0,false),true);
}
console.log("D13 native rows:",n,"; five comparisons per row");
