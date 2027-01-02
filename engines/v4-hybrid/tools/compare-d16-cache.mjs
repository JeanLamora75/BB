import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const root=process.argv[2],{ReachCache}=await import(pathToFileURL(root+"/reach-cache.js"));
const {nativeDistanceCache}=await import(pathToFileURL(root+"/drefsante-distance.js"));
const {nativeNeighbourCache}=await import(pathToFileURL(root+"/drefsante-neighbour-cache.js"));
const counts={boards:0,scope:0,geometry:0,destinations:0,neighbors:0,neighborEntries:0,staleMaps:0,freshMaps:0};
const errors={},failures=[];
function check(kind,a,b,where){
 if(JSON.stringify(a)===JSON.stringify(b))return;
 errors[kind]=(errors[kind]??0)+1;
 if(failures.length<20)failures.push({kind,where,actual:a,expected:b});
}
const ids=["a","c","b"],round=p=>Math.round(Number(p)*1e9)/1e9;
let initial,proneState,match,cache,origin,target,oldB,movedB,warmFlags,warmBuffers,stage,initialPath,initialOther,rawPath,label;
const replace=(s,id,patch)=>({...s,players:s.players.map(p=>p.id===id?{...p,...patch}:p)});
const map=(cache,s,id)=>cache.getPossibleMoves(s,id).map(c=>[c.caseId,c.cost,round(c.probability)]);
const fromNative=s=>s?s.split(",").map(row=>{const [id,c,p]=row.split(":");return [Number(id),Number(c),round(p)];}):[];
const geom=s=>{const d=nativeDistanceCache(s),a=[];for(const ball of [false,true])for(const diag of [false,true])a.push(d.distance(origin,target,ball,diag));return a;};
const nids=(s,side,pos)=>nativeNeighbourCache(s).opposite(side,pos).map(p=>p.id).join(",");
for(const line of readFileSync(process.argv[3],"utf8").split(/\r?\n/)){
 if(line.startsWith("BOARD|")){
  const [,xs,ys,mas]=line.split("|"),[x,y,ma]=[xs,ys,mas].map(Number),dx=x<13?1:-1,dy=y<7?1:-1;
  origin={x,y};target={x:x+2*dx,y:y+2*dy};oldB={x:x+dx,y:y+dy};movedB={x:x+3*dx,y:y+dy};
  const p=(id,side,position)=>({id,side,position,posture:"standing",ma,st:3,ag:3,av:8,skills:[],used:false});
  initial=match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players:[p("a",0,origin),p("c",0,{x:x+3*dx,y}),p("b",1,oldB)],ball:{kind:"offPitch"}};
  cache=new ReachCache();label=line;stage="initial";counts.boards++;
  initialPath=cache.getPathsToGoToSquare(initial,"a",target);
  initialOther=cache.getPathsToGoToSquare(initial,"c",target);
  rawPath=cache.getMovementPathsToSquare(initial,"a",target);
  const lugl=cache.lugl(initial,"a");
  for(const id of ids)cache.getPathsToGoToSquare(initial,id,target);
  geom(initial);nids(initial,0,origin);nids(initial,1,oldB);
  const d=nativeDistanceCache(initial),n=nativeNeighbourCache(initial),neighborBefore=n.opposite(0,origin),neighborCounts=n.counts;
  cache.cleanCached(initial);assert.equal(d.cachedPairCount,0);assert.deepEqual(n.counts,neighborCounts);assert.equal(cache.getPathsToGoToSquare(initial,"a",target),initialPath);
  geom(initial);const pairs=d.cachedPairCount;
  cache.invalidateNativePlayer(initial,"a");
  assert.equal(cache.isNativeReachCalculated(initial,"a"),false);assert.equal(cache.isNativeReachCalculated(initial,"c"),true);assert.equal(cache.isNativeReachCalculated(initial,"b"),true);
  assert.equal(cache.getPathsToGoToSquare(initial,"c",target),initialOther);assert.equal(cache.lugl(initial,"a"),lugl);assert.equal(d.cachedPairCount,pairs);assert.equal(n.opposite(0,origin),neighborBefore);
  assert.notEqual(cache.getPathsToGoToSquare(initial,"a",target),initialPath);assert.notEqual(cache.getMovementPathsToSquare(initial,"a",target),rawPath);
  const path=cache.getPathsToGoToSquare(initial,"a",target),pairs2=d.cachedPairCount;
  cache.clearBuffersBecauseOnePlayerHasMoved(initial);assert.deepEqual(n.counts,[0,0]);assert.equal(d.cachedPairCount,pairs2);assert.equal(cache.getPathsToGoToSquare(initial,"a",target),path);
  assert.notEqual(n.opposite(0,origin),neighborBefore);
 }else if(line.startsWith("SCOPE|")){
  const [,tag,a,c,b,s,o]=line.split("|"),flags=[a,c,b].map(x=>x==="true"),buffers=[Number(s),Number(o)];counts.scope++;
  if(tag==="warm"){warmFlags=flags;warmBuffers=buffers;check("warm",flags,[true,true,true],label);}
  if(tag==="geometry"){check("geometry scope",flags,warmFlags,label);check("geometry buffers",buffers,warmBuffers,label);}
  if(tag==="player"){check("player scope",flags,[false,true,true],label);check("player buffers",buffers,warmBuffers,label);}
  if(tag==="used"){check("used scope",flags,[false,true,true],label);check("used buffers",buffers,warmBuffers,label);}
  if(tag==="move"){check("move scope",flags,[false,false,true],label);}
  if(tag==="neighbors"){check("neighbor scope",flags,[false,false,true],label);check("neighbor buffers",buffers,[0,0],label);}
 }else if(line.startsWith("GEOM|")){
  const [,tag,raw]=line.split("|");
  if(tag!==stage){
   if(tag==="prone"){match=replace(match,"a",{posture:"prone"});proneState=match;}
   if(tag==="standing")match=replace(match,"a",{posture:"standing"});
   if(tag==="used")match=replace(match,"a",{used:true});
   if(tag==="usedRestored")match=replace(match,"a",{used:false});
   if(tag==="moved")match=replace(match,"b",{position:movedB});
   if(tag==="ball")match={...match,ball:{kind:"loose",position:oldB}};
   if(tag==="fresh"||tag==="ballFresh")match={...match};
   if(["prone","standing","used","usedRestored","moved","ball","fresh","ballFresh"].includes(tag)){
    for(const id of ids)assert.equal(cache.isNativeReachCalculated(match,id),false);
    assert.equal(cache.isNativeReachCalculated(initial,"a"),true);
   }
   stage=tag;
  }
  const expected=raw.split(",").map(Number);
  check("geometry",geom(match),expected,label+" "+tag);
  check("fresh geometry",geom({...match}),expected,label+" "+tag);
  counts.geometry+=expected.length;
 }else if(line.startsWith("MOVES|")){
  const [,tag,id,raw]=line.split("|"),expected=fromNative(raw),actual=map(cache,match,id);
  check("moves",actual,expected,label+" "+tag+" "+id);
  check("fresh paths",map(new ReachCache(),{...match},id),expected,label+" "+tag+" "+id);
  counts.destinations+=expected.length;counts.freshMaps++;
 }else if(line.startsWith("STALEPATH|")){
  const [,tag,id,raw]=line.split("|");
  check("retained native predecessor",map(cache,tag==="initial"?initial:proneState,id),fromNative(raw),label+" "+tag);
  counts.staleMaps++;
 }else if(line.startsWith("NEIGHALL|")){
  const [,tag,side,id,expected]=line.split("|"),key=Number(id);
  const state=tag==="initial"?initial:tag==="prone"?replace(initial,"a",{posture:"prone"}):replace(initial,"b",{position:movedB});
  check("neighbor ordered",nids(state,Number(side),{x:key%26,y:Math.floor(key/26)}),expected,label+" "+tag+" "+side+" "+id);
  counts.neighborEntries++;
 }else if(line.startsWith("NEIGH|")){
  const moved=replace(initial,"b",{position:movedB});
  const [,,left,right]=line.split("|");
  check("neighbors",nids(moved,0,origin),left,label);
  check("neighbors",nids(moved,1,oldB),right,label);counts.neighbors+=2;
 }else if(line.startsWith("STALE|")){
  const [,distance,neighbors]=line.split("|");
  // Native mutable cache is stale until the explicit clears. The immutable
  // V4 predecessor still describes precisely that predecessor's geometry.
  check("stale geometry",nativeDistanceCache(initial).distance(origin,target,false,true),Number(distance),label);
  check("stale neighbors",nids(initial,0,origin),neighbors,label);counts.neighbors++;
 }
}
console.log("D16 matrix",JSON.stringify(counts),"divergences",JSON.stringify(errors));
for(const f of failures)console.error(JSON.stringify(f));
assert.equal(counts.boards,9);assert.equal(counts.scope,54);assert.equal(counts.freshMaps,270);
assert.equal(counts.staleMaps,18);assert.equal(counts.neighborEntries,9*3*2*390);
assert.deepEqual(errors,{});
