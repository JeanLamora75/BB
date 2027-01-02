import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const root=process.argv[2];
const {ReachCache}=await import(pathToFileURL(root+"/reach-cache.js"));
const {shortestAcceptableReachPath,acceptableReachPathOfCost,reconstructReachEdges}=await import(pathToFileURL(root+"/reach.js"));
const {selectDrefsanteBlitzPath}=await import(pathToFileURL(root+"/drefsante-action-availability.js"));
const {potentiallyBestPath}=await import(pathToFileURL(root+"/drefsante-path-policy.js"));
const failures=[],counts={boards:0,squares:0,variants:0,shortest:0,exact:0,blitzAlternatives:0,blitzPaths:0,blitzShorterChosen:0,blitzBoards:0,predicates:0},errors={};
let match,options,cache,seen,label;
const index=q=>q.y*26+q.x;
const round=n=>Math.round(Number(n)*1e9)/1e9;
const seq=s=>(s.match(/-?\d+/g)??[]).map(Number);
const check=(type,a,b,where)=>{
 if(JSON.stringify(a)===JSON.stringify(b))return;
 errors[type]=(errors[type]??0)+1;
 if(failures.length<25)failures.push({type,where,actual:a,expected:b});
};
function native(s){
 if(s==="-")return null;
 const [cost,prob,leap,destination,sequence]=s.split(":");
 return [Number(cost),round(prob),leap==="true",leap==="true"?Number(destination):-1,seq(sequence)];
}
function v4(n){
 if(!n)return null;
 const e=reconstructReachEdges(n),leap=e.find(x=>x.kind==="leap");
 return [n.steps,round(n.probability),!!leap,leap?index(leap.destination):-1,[index(match.players[0].position),...e.slice(0,-1).map(x=>index(x.destination))]];
}
const sorted=a=>a.map(x=>JSON.stringify(x)).sort();
for(const line of readFileSync(process.argv[3],"utf8").split(/\r?\n/)){
 if(line.startsWith("BOARD|")){
  const [,xs,ys,mas,ls,skill]=line.split("|"),[x,y,ma,layout]=[xs,ys,mas,ls].map(Number),dx=x<13?1:-1,dy=y<7?1:-1;
  const p=(id,side,x,y,ma,skills=[])=>({id,side,position:{x,y},posture:"standing",ma,st:3,ag:3,av:8,skills,used:false});
  const players=[p("a",0,x,y,ma,skill==="-"?[]:skill.split(","))];
  if(layout>=1)players.push(p("b",1,x+dx,y,3));
  if(layout>=2)players.push(p("c",1,x,y+dy,3));
  if(layout>=3)players.push(p("d",0,x+dx,y+dy,3));
  if(layout>=4)players.push(p("target",1,x+(ma+1)*dx,y,3));
  if(layout===5)players.push(p("e",1,x+2*dx,y+dy,3));
  match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"offPitch"}};
  cache=new ReachCache();options={};seen=[];label=line;counts.boards++;
 }else if(line.startsWith("SQUARE|")){
  const [,idS,cost,prob,leap,bestPath,all,shortest,exact]=line.split("|"),id=Number(idS),where=label+" destination "+id;
  seen.push(id);counts.squares++;
  const {best,paths}=cache.getPathsToGoToSquare(match,"a",{x:id%26,y:Math.floor(id/26)},options);
  const expected=all?all.split(";").map(native):[],actual=paths.map(v4);
  counts.variants+=expected.length;
  check("variants",sorted(actual),sorted(expected),where);
  const bp=best?v4(best):null,expectedPath=seq(bestPath);
  check("best",bp?[bp[0],bp[1],bp[2]?bp[3]:-1,[...bp[4],id]]:null,[Number(cost),round(prob),Number(leap),expectedPath],where);
  counts.shortest++;check("shortest",v4(shortestAcceptableReachPath(paths)),native(shortest),where);
  if(exact)for(const e of exact.split(";")){
   const k=e.indexOf("="),c=Number(e.slice(0,k));
   counts.exact++;check("exact",v4(acceptableReachPathOfCost(paths,c)),native(e.slice(k+1)),where);
  }
  if(expected.some(n=>n[0]<Number(cost)))counts.blitzAlternatives++;
 }else if(line.startsWith("BLITZ|")){
  const [,idS,cost,prob,leap,bestPath]=line.split("|"),id=Number(idS),q={x:id%26,y:Math.floor(id/26)},where=label+" blitz "+id;
  const {best,paths}=cache.getPathsToGoToSquare(match,"a",q,options);
  const selected=selectDrefsanteBlitzPath(best,paths,match.players[0].ma+2),node=v4(selected);
  counts.blitzPaths++;
  if(best&&selected&&selected.steps<best.steps)counts.blitzShorterChosen++;
  check("blitz",node?[node[0],node[1],node[2]?node[3]:-1,[...node[4],id]]:null,[Number(cost),round(prob),Number(leap),seq(bestPath)],where);
 }else if(line.startsWith("BLITZEND|")){
  counts.blitzBoards++;
  const target=match.players.find(p=>p.id==="target").position,ids=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const q={x:target.x+dx,y:target.y+dy};
   if(q.x<0||q.y<0||q.x>=26||q.y>=15||match.players.some(p=>index(p.position)===index(q)))continue;
   const {best,paths}=cache.getPathsToGoToSquare(match,"a",q,options);
   const selected=selectDrefsanteBlitzPath(best,paths,match.players[0].ma+2);
   if(selected)ids.push(index(q));
  }
  check("blitz destinations",ids.sort((a,b)=>a-b),seq(line.split("|")[1]),label);
 }else if(line.startsWith("PRED|")){
  const [,n,prob,leap,oldLeap,oldAcceptable,accepted,acceptable,best]=line.split("|"),b=x=>x==="true";
  const result=potentiallyBestPath({sizeWithLeap:Number(n),probability:Number(prob),containsLeap:b(leap)},[{sizeWithLeap:3,probability:.8,containsLeap:b(oldLeap),acceptable:b(oldAcceptable),best:true}]);
  counts.predicates++;
  check("predicate",[result.accepted,result.paths[0].acceptable,result.paths[0].best],[b(accepted),b(acceptable),b(best)],line);
 }else if(line==="END"){
  check("destinations",cache.getPossibleMoves(match,"a",options).filter(e=>!e.stationary).map(e=>e.caseId),seen,label);
 }
}
console.log("D15 matrix",JSON.stringify(counts),"divergences",JSON.stringify(errors));
for(const failure of failures)console.error(JSON.stringify(failure));
assert.equal(counts.boards,144);
assert.equal(counts.blitzBoards,48);
assert.equal(counts.predicates,144);
assert.ok(counts.blitzPaths>0);
assert.ok(counts.blitzShorterChosen>0,"matrix must exercise a shorter path actually selected for the strike");
assert.ok(counts.blitzAlternatives>0,"matrix must include shorter acceptable routes");
assert.deepEqual(errors,{});
