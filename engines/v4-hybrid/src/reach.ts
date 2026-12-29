import {beginNativeWorklistPass} from "./drefsante-worklist.js";
import {redundantLeapExtension} from "./drefsante-leap-policy.js";
import {nativePathIdentityKey} from "./drefsante-path-identity.js";
import {compareNativeBest,insertNativePath,type NativeStoredPath} from "./drefsante-path-policy.js";
import {onPitch,type MatchState,type Position,type Player} from "./state.js";
import {prepareReachGrid} from "./reach-grid.js";
import {leapDestinations,prepareLeapChecks} from "./leap-checks.js";
import {probability as checkProbability} from "./dice.js";
export type ReachNode=Readonly<{edge?:"move"|"leap";containsLeap?:boolean;position:Position;steps:number;probability:number;previous:ReachNode|null}>;
export const REACH_IMPROVEMENT=0.000001;
export function calculateReach(match:MatchState,player:Player,options:{spent?:number;blizzard?:boolean}={}){
 const grid=prepareReachGrid(match,player,options.blizzard);
 const spent=options.spent??0;
 const limit=player.ma+(player.skills.includes("Sprint")?3:2);
 if(!Number.isInteger(spent)||spent<0||spent>limit)throw new Error("invalid movement spent");
 const origin:ReachNode={position:{...player.position!},steps:0,probability:1,previous:null};
 const best=new Map<number,ReachNode>([[grid.index(origin.position),origin]]);
 let frontier=[origin];
 for(let step=0;step<limit-spent&&frontier.length;step++){
  const layer=new Map<number,ReachNode>();
  for(const node of frontier){
   if(node.steps>0&&grid.terminal(node.position))continue;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy)continue;
    const position={x:node.position.x+dx,y:node.position.y+dy};
    if(!onPitch(match,position))continue;
    const key=grid.index(position);
    const probability=node.probability*grid.stepProbability(node.position,position,spent+step);
    if(probability<=0||probability<=(best.get(key)?.probability??0)+REACH_IMPROVEMENT)continue;
    if(probability<=(layer.get(key)?.probability??0))continue;
    layer.set(key,{position,steps:step+1,probability,previous:node});
   }
  }
  frontier=[...layer.values()];
  for(const [key,node] of layer)best.set(key,node);
 }
 best.delete(grid.index(origin.position));
 return {origin,destinations:best};
}
// Ordinary standing movement only. No jump, skill retries, pickup probability,
// or Drefsante shorter alternatives yet. No arbitrary search budget.

export function reconstructReachPath(node:ReachNode):readonly Position[]{
 const path:Position[]=[];
 for(let current:ReachNode|null=node;current?.previous;current=current.previous)
  path.push({...current.position});
 return path.reverse();
}

/** Cost-layered approximation of Drefsante propagation with Leap availability. */
export function calculateReachAlternatives(match:MatchState,player:Player,options:{spent?:number;blizzard?:boolean;leapUsed?:boolean;excludedDestinations?:readonly Position[]}={}){
 const grid=prepareReachGrid(match,player,options.blizzard);
 const spent=options.spent??0,limit=player.ma+(player.skills.includes("Sprint")?3:2);
 if(!Number.isInteger(spent)||spent<0||spent>limit)throw new Error("invalid movement spent");
 const origin:ReachNode={position:{...player.position!},steps:0,probability:1,previous:null};
 type Entry={node:ReachNode;facts:NativeStoredPath};
 const stored=new Map<number,Entry[]>();
 const originKey=grid.index(origin.position);
 const excluded=new Set((options.excludedDestinations??[]).map(position=>{
  if(!onPitch(match,position))throw new Error("invalid excluded reach destination");
  return grid.index(position);
 }));
 const layers=new Map<number,Map<string,ReachNode>>();
 const identity=(node:ReachNode)=>{
  const squares:number[]=[];
  let leapDestination:number|null=null;
  for(let n:ReachNode|null=node;n?.previous;n=n.previous){
   const square=grid.index(n.position);
   squares.push(square);
   if(n.edge==="leap")leapDestination=square;
  }
  return nativePathIdentityKey({squares,leapDestination});
 };
 const offer=(node:ReachNode,position:Position,cost:number,edge:"move"|"leap",p:number)=>{
  const key=grid.index(position),steps=node.steps+cost;
  if(steps>limit-spent||key===originKey||excluded.has(key)||p<=0)return;
  for(let n:ReachNode|null=node;n;n=n.previous)if(grid.index(n.position)===key)return;
  const containsLeap=!!node.containsLeap||edge==="leap";
  const probability=node.probability*p;
  let layer=layers.get(steps);
  if(!layer){layer=new Map();layers.set(steps,layer);}
  const candidate:ReachNode={position,steps,probability,previous:node,edge,containsLeap};
  const k=JSON.stringify([key,identity(candidate)]);
  if(!layer.has(k))layer.set(k,candidate);
 };
 const expand=(node:ReachNode)=>{
  if(node.steps>0&&grid.terminal(node.position))return;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const position={x:node.position.x+dx,y:node.position.y+dy};
   if(onPitch(match,position))offer(node,position,1,"move",grid.stepProbability(node.position,position,spent+node.steps));
  }
  const used=!!options.leapUsed||!!node.containsLeap;
  for(const position of leapDestinations(match,player,node.position,limit-spent-node.steps,used)){
   if(node.previous&&redundantLeapExtension(node.position,position,{
    onPitch:q=>onPitch(match,q),
    occupied:q=>grid.occupied[grid.index(q)]!==0,
    zones:q=>grid.zones[grid.index(q)]!
   }))continue;
   const leap=prepareLeapChecks(match,player,node.position,position,spent+node.steps,used,options.blizzard);
   const p=leap.checks.filter(c=>c.kind!=="pickup").reduce((v,c)=>v*checkProbability(c.check),1);
   offer(node,position,leap.movementCost,"leap",p);
  }
 };
 expand(origin);
 // Keep cost-layer acceptance for now; order expansions by native destination distance.
 for(let step=1;step<=limit-spent;step++){
  const layer=layers.get(step);
  if(!layer)continue;
  for(const node of layer.values()){
   const key=grid.index(node.position),entries=stored.get(key)??[];
   const facts={sizeWithLeap:node.steps,probability:node.probability,containsLeap:!!node.containsLeap};
   if(entries.some(e=>identity(e.node)===identity(node)))continue;
   const result=insertNativePath(facts,entries.map(e=>e.facts));
   const updated=result.paths.map((f,i)=>({node:i<entries.length?entries[i]!.node:node,facts:f}));
   stored.set(key,updated);
  }
  const byDestination=new Map<number,ReachNode[]>();
  const pass=beginNativeWorklistPass([],grid.index);
  for(const node of layer.values()){
   const key=grid.index(node.position);
   if(!stored.get(key)?.some(e=>e.node===node&&e.facts.acceptable))continue;
   const nodes=byDestination.get(key)??[];
   nodes.push(node);byDestination.set(key,nodes);
   pass.addDestination(node.position);
  }
  const ordered=pass.finish(excluded,origin.position,q=>grid.occupied[grid.index(q)]!==0);
  for(const position of ordered.destinations)for(const node of byDestination.get(grid.index(position))??[])expand(node);
 }
 const alternatives=new Map<number,ReachNode[]>();
 const bestPaths=new Map<number,ReachNode>();
 for(const [key,entries] of stored){
  const nodes=entries.filter(e=>e.facts.acceptable).map(e=>e.node);
  if(nodes.length)alternatives.set(key,nodes);
  const best=entries.find(e=>e.facts.acceptable&&e.facts.best);
  if(best)bestPaths.set(key,best.node);
 }
 return {origin,alternatives,bestPaths};
}
export type ReachDestinationPaths=Readonly<{
 best:ReachNode;
 alternatives:readonly ReachNode[];
}>;
/** Separate best from retained length/probability alternatives.
 * Native Drefsante acceptability beyond ordinary movement is pending.
 */
export function describeReachAlternatives(nodes:readonly ReachNode[],previous?:ReachNode):ReachDestinationPaths|undefined{
 if(!nodes.length)return undefined;
 let best=previous&&nodes.includes(previous)?previous:nodes[0]!;
 const start=nodes.indexOf(best)+1;
 const facts=(node:ReachNode)=>({sizeWithLeap:node.steps,probability:node.probability,containsLeap:!!node.containsLeap});
 for(const node of nodes.slice(start)){
  if(compareNativeBest(facts(node),facts(best)).replace)best=node;
 }
 return {best,alternatives:nodes.filter(node=>node!==best)};
}

/** Typed reconstruction preserves leap edges and their actual movement cost. */
export function reconstructReachEdges(node:ReachNode){
 const edges:{destination:Position;kind:"move"|"leap";movementCost:number}[]=[];
 for(let current:ReachNode|null=node;current?.previous;current=current.previous){
  edges.push({destination:{...current.position},kind:current.edge??"move",movementCost:current.steps-current.previous.steps});
 }
 return edges.reverse();
}

/** Drefsante PathsToGoToASquare.getShortestPath (offsets 0–78).
 * Input contains only retained acceptable paths. Equal costs keep first entry;
 * Java HashSet iteration order is not reproduced.
 */
export function shortestAcceptableReachPath(nodes:readonly ReachNode[]):ReachNode|undefined{
 let shortest:ReachNode|undefined;
 for(const node of nodes)if(!shortest||node.steps<shortest.steps)shortest=node;
 return shortest;
}
/** Drefsante PathsToGoToASquare.getPathOfSize (offsets 0–57). */
export function acceptableReachPathOfCost(nodes:readonly ReachNode[],cost:number):ReachNode|undefined{
 return nodes.find(node=>node.steps===cost);
}
