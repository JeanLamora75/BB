import {luglNativeRush,luglNativeDodge,luglNativeStep,luglNativeImproves} from "./lugl-native-probability.js";
import {distance} from "./move-checks.js";
import {assessNativeTackleOrLeap} from "./drefsante-tackle-probability.js";
import {nativeMovementProbabilityChecks,type NativeMovementProbabilityStep} from "./drefsante-probability-checks.js";
import {nativePathProbability} from "./drefsante-path-probability.js";
import {excludesNativeSource} from "./drefsante-exclusion-policy.js";
import {nativeMinMovement} from "./drefsante-distance.js";
import {beginNativeWorklistPass} from "./drefsante-worklist.js";
import {redundantLeapExtension} from "./drefsante-leap-policy.js";
import {nativeHashSetOrder} from "./drefsante-hash-order.js";
import {nativePathHash} from "./drefsante-path-hash.js";
import {nativePathIdentityKey} from "./drefsante-path-identity.js";
import {compareNativeBest,insertNativePath,type NativeStoredPath} from "./drefsante-path-policy.js";
import {onPitch,type MatchState,type Position,type Player} from "./state.js";
import {prepareReachGrid} from "./reach-grid.js";
import {leapDestinations,prepareLeapChecks} from "./leap-checks.js";
import {probability as checkProbability} from "./dice.js";
export type ReachNode=Readonly<{edge?:"move"|"leap";containsLeap?:boolean;position:Position;steps:number;probability:number;previous:ReachNode|null}>;
export const REACH_IMPROVEMENT=0.000001;
export function calculateReach(match:MatchState,player:Player,options:{spent?:number;blizzard?:boolean}={}){
 if(!player.position||player.posture==="stunned")throw new Error("standing reach actor required or prone actor");
 const nativeBoard={...match,players:match.players.map(p=>p.distracted&&p.side!==player.side?{...p,posture:"stunned" as const}:p)};
 const grid=prepareReachGrid(nativeBoard,{...player,posture:"standing"});
 const spent=options.spent??0;
 const budget=Math.max(0,player.ma-(player.posture==="prone"?3:0));
 const limit=Math.min(12,budget+(player.skills.includes("Sprint")?3:2));
 if(!Number.isInteger(spent)||spent<0||spent>limit)throw new Error("invalid movement spent");
 const origin:ReachNode={position:{...player.position},steps:0,probability:1,previous:null};
 const best=new Map<number,ReachNode>([[grid.index(origin.position),origin]]);
 const rush=luglNativeRush(player.skills.includes("Sure Feet"));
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
    if(grid.occupied[key])continue;
    const dodge=grid.zones[grid.index(node.position)]?luglNativeDodge(player.ag,grid.zones[key]!,player.skills.includes("Dodge")):1;
    const probability=luglNativeStep(node.probability,spent+step>=budget?rush:1,dodge);
    if(!luglNativeImproves(probability,best.get(key)?.probability??0))continue;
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
// Native BB2016 estimates: weather and actual reroll consumption belong to execution.

export function reconstructReachPath(node:ReachNode):readonly Position[]{
 const path:Position[]=[];
 for(let current:ReachNode|null=node;current?.previous;current=current.previous)
  path.push({...current.position});
 return path.reverse();
}

/** Destination-ordered pass approximation of Drefsante propagation with Leap availability. */
export type DrefsanteReachOptions={spent?:number;blizzard?:boolean;leapUsed?:boolean;excludedDestinations?:readonly Position[];dodgeUsed?:boolean;sureFeetUsed?:boolean;proUsed?:boolean;dodgeAttempted?:boolean};
export function calculateReachAlternatives(match:MatchState,player:Player,options:DrefsanteReachOptions={}){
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
 let pending=new Map<string,ReachNode>();
 const seen=new Set<string>();
 const nativeExcluded=new Set<number>();
 const reinspect=new Map<number,Position>();
 const probabilitySteps=new WeakMap<ReachNode,NativeMovementProbabilityStep[]>();
 const dodgeAttempted=new WeakSet<ReachNode>();
 if(options.dodgeAttempted)dodgeAttempted.add(origin);
 const nativeStep=(node:ReachNode,position:Position,edge:"move"|"leap")=>{
  const opponents=match.players.filter(p=>p.side!==player.side&&p.posture==="standing"&&p.position&&distance(p.position,node.position)===1)
   .map(p=>({strength:p.st,skills:p.skills,adjacentToDestination:distance(p.position!,position)===1}));
  const facts=assessNativeTackleOrLeap(player,grid.zones[grid.index(node.position)]!,grid.zones[grid.index(position)]!,opponents,edge==="leap",dodgeAttempted.has(node));
  const attemptsDodge=edge==="move"&&facts.dodgeOrLeap<1&&grid.index(position)!==originKey;
  // Native evaluateMoveOneSquare offsets 110–169: check spent before the edge.
  const before=spent+node.steps;
  const rushes=before<player.ma?0:edge==="leap"&&before===player.ma?2:1;
  return {...facts,attemptsDodge,leap:edge==="leap",skipAgility:edge==="move"&&!grid.zones[grid.index(node.position)],gfi:rushes?grid.rush**rushes:undefined};
 };
 const pathIdentityFacts=(node:ReachNode)=>{
  const squares:number[]=[];
  let leapDestination:number|null=null;
  for(let n:ReachNode|null=node;n?.previous;n=n.previous){
   const square=grid.index(n.position);
   squares.push(grid.index(n.previous.position));
   if(n.edge==="leap")leapDestination=square;
  }
  return {squares,leapDestination};
 };
 const identity=(node:ReachNode)=>nativePathIdentityKey(pathIdentityFacts(node));
 const orderedEntries=(entries:readonly Entry[])=>nativeHashSetOrder(entries,e=>{const f=pathIdentityFacts(e.node);return nativePathHash(f.squares,f.leapDestination);});
 const scheduleNeighbours=(position:Position)=>{
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     if(!dx&&!dy)continue;
     const q={x:position.x+dx,y:position.y+dy};
     if(onPitch(match,q)&&!excluded.has(grid.index(q)))reinspect.set(grid.index(q),q);
    }
 };
 const offer=(node:ReachNode,position:Position,cost:number,edge:"move"|"leap",p:number)=>{
  const key=grid.index(position),steps=node.steps+cost;
  if(steps>limit-spent||key===originKey||excluded.has(key)||nativeExcluded.has(key)||p<=0)return;
  for(let n:ReachNode|null=node;n;n=n.previous)if(grid.index(n.position)===key){scheduleNeighbours(position);return;}
  const containsLeap=!!node.containsLeap||edge==="leap";
  const stepFacts=nativeStep(node,position,edge);
  const stepsForProbability=[...(probabilitySteps.get(node)??[]),stepFacts];
  const checks=nativeMovementProbabilityChecks(stepsForProbability,{dodge:player.skills.includes("Dodge")&&!options.dodgeUsed,sureFeet:player.skills.includes("Sure Feet")&&!options.sureFeetUsed});
  const probability=nativePathProbability(checks,player.skills.includes("Pro")&&!options.proUsed).probability;
  const candidate:ReachNode={position,steps,probability,previous:node,edge,containsLeap};
  probabilitySteps.set(candidate,stepsForProbability);
  if(dodgeAttempted.has(node)||stepFacts.attemptsDodge)dodgeAttempted.add(candidate);
  const k=JSON.stringify([key,identity(candidate)]);
  if(!seen.has(k)){seen.add(k);pending.set(k,candidate);}
  else scheduleNeighbours(position);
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
 let referenceProbability=0;
 for(const node of pending.values())if(node.edge==="move"){
  referenceProbability=Math.max(referenceProbability,node.probability);
  if(node.probability>0.99)nativeExcluded.add(grid.index(node.position));
 }
 // Destination-ordered passes. Newly generated candidates enter the next pass.
 let continuePasses=true;
 while(continuePasses&&(pending.size||reinspect.size)){
  const current=pending;
  pending=new Map();
  const byDestination=new Map<number,ReachNode[]>();
  const pass=beginNativeWorklistPass([...reinspect.values()],grid.index);
  reinspect.clear();
  for(const node of current.values()){
   const key=grid.index(node.position),nodes=byDestination.get(key)??[];
   nodes.push(node);byDestination.set(key,nodes);pass.addDestination(node.position);
  }
  const ordered=pass.finish(excluded,origin.position,q=>grid.occupied[grid.index(q)]!==0);
  for(const position of ordered.destinations){
   const key=grid.index(position),nodes=byDestination.get(key)??[];
   for(const node of nodes){
    const entries=stored.get(key)??[];
    const facts={sizeWithLeap:node.steps,probability:node.probability,containsLeap:!!node.containsLeap};
    if(node.previous?.previous&&nativeExcluded.has(key))continue;
    scheduleNeighbours(position);
    if(entries.some(e=>identity(e.node)===identity(node)))continue;
    const ordered=orderedEntries(entries);
    const result=insertNativePath(facts,ordered.map(e=>e.facts));
    if(result.accepted)pass.markChanged();

    // Native evaluateNeighbour stores rejected identities too (offsets 744–750).
    const retained=entries.map(e=>({node:e.node,facts:result.paths[ordered.indexOf(e)]!}));
    if(result.accepted)retained.push({node,facts:result.paths[ordered.length]!});
    if(!result.accepted)retained.push({node,facts:{...facts,acceptable:false,best:false}});
    stored.set(key,retained);
    if(node.previous?.previous&&excludesNativeSource(facts,referenceProbability,
     nativeMinMovement(origin.position,node.position,q=>grid.occupied[grid.index(q)]!==0)))
     nativeExcluded.add(grid.index(node.previous.position));
   }
   for(const entry of orderedEntries(stored.get(key)??[]))if(entry.facts.acceptable)expand(entry.node);
  }
  continuePasses=pass.finish(excluded,origin.position,q=>grid.occupied[grid.index(q)]!==0).continuePasses;
 }
 const alternatives=new Map<number,ReachNode[]>();
 const bestPaths=new Map<number,ReachNode>();
 for(const [key,entries] of stored){
  const nodes=orderedEntries(entries).filter(e=>e.facts.acceptable).map(e=>e.node);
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
 * Input order follows the native ordinary-bucket model when produced by calculateReachAlternatives.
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
