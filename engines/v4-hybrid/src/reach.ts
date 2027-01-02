import {luglNativeRush,luglNativeDodge,luglNativeStep,luglNativeImproves} from "./lugl-native-probability.js";
import {distance} from "./move-checks.js";
import {nativeNeighbourCache} from "./drefsante-neighbour-cache.js";
import {assessNativeTackleOrLeap} from "./drefsante-tackle-probability.js";
import {nativeMovementProbabilityChecks,type NativeMovementProbabilityStep} from "./drefsante-probability-checks.js";
import {nativePathProbability} from "./drefsante-path-probability.js";
import {excludesNativeSource} from "./drefsante-exclusion-policy.js";
import {nativeDistanceCache,nativePlayerMovementBudget,type NativeMovementContext} from "./drefsante-distance.js";
import {beginNativeWorklistPass} from "./drefsante-worklist.js";
import {redundantLeapExtension} from "./drefsante-leap-policy.js";
import {NativeHashSet} from "./drefsante-hash-order.js";
import {nativePathHash} from "./drefsante-path-hash.js";
import {nativePathIdentityKey} from "./drefsante-path-identity.js";
import {compareNativeBest,insertNativePathWithSelection,type NativeStoredPath} from "./drefsante-path-policy.js";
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

/** Source-ordered Drefsante-style propagation with Leap availability.
 * Qualified on documented reference scenarios; not a universal equivalence claim. */
export type DrefsanteReachOptions={spent?:number;blizzard?:boolean;leapUsed?:boolean;excludedDestinations?:readonly Position[];dodgeUsed?:boolean;sureFeetUsed?:boolean;proUsed?:boolean;dodgeAttempted?:boolean;nativeMovement?:NativeMovementContext;bloodLustRollDone?:boolean};
export function calculateReachAlternatives(match:MatchState,player:Player,options:DrefsanteReachOptions={}){
 const context=options.nativeMovement;
 if(!player.position)throw new Error("reach actor outside pitch");
 let origin:ReachNode={position:{...player.position},steps:0,probability:1,previous:null};
 const budget=context?nativePlayerMovementBudget(player,context):undefined;
 const skill=(name:string)=>player.skills.some(s=>s.replace(/ /g,"").toLowerCase()===name.toLowerCase());
 const chain=!!context&&skill("BallAndChain");
 const bloodLust=!!context&&skill("BloodLust")&&!options.bloodLustRollDone&&!player.bloodLustActive;
 const bloodLustFactor=(position:Position)=>!bloodLust||match.players.some(q=>q.id!==player.id&&q.side===player.side&&q.position&&q.rosterType==="Thrall"&&!(match.ball.kind==="carried"&&match.ball.playerId===q.id)&&distance(q.position,position)===1)?1:5/6;
 const rise=context&&player.posture==="prone"&&!player.skills.some(s=>s.replace(/ /g,"")==="JumpUp")?3:0;
 const spent=context?context.movementSpent+rise:options.spent??0;
 const limit=budget===undefined?player.ma+(player.skills.includes("Sprint")?3:2):spent+budget;
 const stationary=!chain&&(budget===undefined||budget!==0&&!player.used);
 if(context&&budget!<=0&&!chain||chain&&budget===0)return {origin,alternatives:new Map<number,ReachNode[]>(),bestPaths:new Map<number,ReachNode>(),stationary};
 if(context)player={...player,posture:"standing"};
 const grid=prepareReachGrid(match,player,options.blizzard);
 if(chain){
  const alternatives=new Map<number,ReachNode[]>(),bestPaths=new Map<number,ReachNode>();
  const excluded=new Set((options.excludedDestinations??[]).map(q=>grid.index(q)));
  for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
   const position={x:origin.position.x+dx!,y:origin.position.y+dy!};
   if(!onPitch(match,position)||excluded.has(grid.index(position)))continue;
   const checks=spent>=player.ma?[{value:grid.rush,hasSkillReroll:skill("SureFeet")&&!options.sureFeetUsed}]:[];
   const probability=context?.phase==="quickSnap"?1:nativePathProbability(checks,skill("Pro")&&!options.proUsed).probability;
   const node:ReachNode={position,steps:1,probability,previous:origin,edge:"move",containsLeap:false};
   alternatives.set(grid.index(position),[node]);bestPaths.set(grid.index(position),node);
  }
  return {origin,alternatives,bestPaths,stationary};
 }
 if(!Number.isInteger(spent)||spent<0||spent>limit)throw new Error("invalid movement spent");
 type Entry={node:ReachNode;facts:NativeStoredPath};
 const stored=new Map<number,NativeHashSet<Entry>>();
 // Native first addition aliases the stored object; later best replacements
 // are independent copies. Best flags on stored alternatives can remain true.
 const remembered=new Map<number,{entry:Entry;linked:boolean}>();
 const originKey=grid.index(origin.position);
 const excluded=new Set((options.excludedDestinations??[]).map(position=>{
  if(!onPitch(match,position))throw new Error("invalid excluded reach destination");
  return grid.index(position);
 }));
 const nativeExcluded=new Set<number>(excluded);
 nativeExcluded.add(originKey);
 const occupied=(q:Position)=>grid.occupied[grid.index(q)]!==0;
 const distances=nativeDistanceCache(match),neighboursCache=nativeNeighbourCache(match);
 const canLeap=context?.phase!=="quickSnap"&&player.skills.includes("Leap")&&!options.leapUsed&&limit-spent>=2;
 for(let y=0;y<match.height;y++)for(let x=0;x<match.width;x++){
  const q={x,y};if(occupied(q)||!distances.canReach(origin.position,q,limit-spent,false,canLeap))nativeExcluded.add(grid.index(q));
 }
 const initial=new Map<number,Position>();
 let schedule:(position:Position)=>void=(position)=>initial.set(grid.index(position),position);
 let markChanged=()=>{};
 let referenceProbability=0;
 let seeding=true;
 const probabilitySteps=new WeakMap<ReachNode,NativeMovementProbabilityStep[]>();
 const dodgeAttempted=new WeakSet<ReachNode>();
 if(options.dodgeAttempted)dodgeAttempted.add(origin);
 const nativeStep=(node:ReachNode,position:Position,edge:"move"|"leap")=>{
  const opponents=neighboursCache.opposite(player.side,node.position).filter(p=>p.posture==="standing")
   .map(p=>({strength:p.st,skills:p.skills,adjacentToDestination:distance(p.position!,position)===1}));
  const facts=assessNativeTackleOrLeap(player,grid.zones[grid.index(node.position)]!,grid.zones[grid.index(position)]!,opponents,edge==="leap",dodgeAttempted.has(node));
  const attemptsDodge=edge==="move"&&facts.dodgeOrLeap<1&&grid.index(position)!==originKey;
  // Native evaluateMoveOneSquare offsets 110–169: check spent before the edge.
  const before=spent+node.steps;
  const rushes=before<player.ma?0:edge==="leap"&&before===player.ma?2:1;
  return {...facts,attemptsDodge,leap:edge==="leap",skipAgility:edge==="move"&&!grid.zones[grid.index(node.position)],...(rushes?{gfi:grid.rush**rushes}:{})};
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
 const identities=new Map<number,Set<string>>();
 const newEntries=()=>new NativeHashSet<Entry>(e=>{const f=pathIdentityFacts(e.node);return nativePathHash(f.squares,f.leapDestination);});
 // Native initialized board neighbour IDs: row-major (observed oracle).
 // Leap targets: neighbours first,
 // then unique reachable second-ring squares in the same traversal order.
 const neighbours=(position:Position)=>[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].map(([dx,dy])=>({x:position.x+dx!,y:position.y+dy!})).filter(q=>onPitch(match,q));
 const scheduleNeighbours=(position:Position)=>{for(const q of neighbours(position))schedule(q);};
 const leapOrder=(position:Position,remaining:number,used:boolean)=>{
  const allowed=new Map(leapDestinations(match,player,position,remaining,used).map(q=>[grid.index(q),q]));
  const near=neighbours(position),order:Position[]=[];
  for(const q of [...near,...near.flatMap(neighbours)]){
   const key=grid.index(q),legal=allowed.get(key);if(legal){order.push(legal);allowed.delete(key);}
  }
  return order;
 };
 const offer=(node:ReachNode,position:Position,cost:number,edge:"move"|"leap",p:number)=>{
  const key=grid.index(position),steps=node.steps+cost;
  if(steps>limit-spent||nativeExcluded.has(key)||p<=0)return;
  for(let n:ReachNode|null=node;n;n=n.previous)if(grid.index(n.position)===key){scheduleNeighbours(position);return;}
  scheduleNeighbours(position);
  // Native equality is checked before evaluating probabilities, including
  // identities of paths rejected in earlier passes.
  const pathFacts=pathIdentityFacts(node);
  pathFacts.squares.push(grid.index(node.position));
  if(edge==="leap")pathFacts.leapDestination=key;
  const identity=nativePathIdentityKey(pathFacts);
  const known=identities.get(key)??new Set<string>();
  if(known.has(identity))return;
  known.add(identity);identities.set(key,known);
  const containsLeap=!!node.containsLeap||edge==="leap";
  const stepFacts=nativeStep(node,position,edge);
  const stepsForProbability=[...(probabilitySteps.get(node)??[]),stepFacts];
  const checks=nativeMovementProbabilityChecks(stepsForProbability,{dodge:player.skills.includes("Dodge")&&!options.dodgeUsed,sureFeet:player.skills.includes("Sure Feet")&&!options.sureFeetUsed});
  const probability=context?.phase==="quickSnap"?1:nativePathProbability(checks,player.skills.includes("Pro")&&!options.proUsed).probability;
  const candidate:ReachNode={position,steps,probability,previous:node,edge,containsLeap};
  probabilitySteps.set(candidate,stepsForProbability);
  if(dodgeAttempted.has(node)||stepFacts.attemptsDodge)dodgeAttempted.add(candidate);
  const entries=stored.get(key)??newEntries(),ordered=entries.values();
  const facts={sizeWithLeap:candidate.steps,probability:candidate.probability,containsLeap:!!candidate.containsLeap};
  const current=remembered.get(key);
  const linkedIndex=current?.linked?ordered.indexOf(current.entry):undefined;
  if(seeding){
   if(edge==="move"){
    referenceProbability=Math.max(referenceProbability,candidate.probability);
    if(candidate.probability>0.99)nativeExcluded.add(key);
   }
   const best=!current||candidate.probability>current.entry.facts.probability+0.00001;
   if(best&&current?.linked)current.entry.facts={...current.entry.facts,best:false};
   const entry={node:candidate,facts:{...facts,acceptable:best,best}};entries.add(entry);
   if(best)remembered.set(key,{entry:current?{node:candidate,facts:{...entry.facts}}:entry,linked:!current});
  }else{
   const result=insertNativePathWithSelection(facts,ordered.map(e=>e.facts),current?.entry.facts,linkedIndex);
   if(result.accepted)markChanged();
   for(const [i,e] of ordered.entries())e.facts=result.paths[i]!;
   const entry={node:candidate,facts:result.accepted?result.paths[ordered.length]!:{...facts,acceptable:false,best:false}};entries.add(entry);
   if(result.replace)remembered.set(key,{entry:current?{node:candidate,facts:{...entry.facts}}:entry,linked:!current});
   if(excludesNativeSource(facts,referenceProbability,distances.distance(origin.position,position,false,!containsLeap)))
    nativeExcluded.add(grid.index(node.position));
  }
  stored.set(key,entries);
 };
 const expand=(node:ReachNode)=>{
  // Native Drefsante Reach continues to enumerate paths through the
  // touchdown zone. The physical replay still scores immediately; R5
  // selects the route native AI proposed, not its later executed suffix.
  if(node.steps>0&&match.ball.kind==="loose"&&distance(match.ball.position,node.position)===0)return;
  for(const position of neighbours(node.position)){
   if(seeding)scheduleNeighbours(position);
   offer(node,position,1,"move",grid.stepProbability(node.position,position,spent+node.steps));
  }
  const used=!!options.leapUsed||!!node.containsLeap;
  for(const position of leapOrder(node.position,limit-spent-node.steps,used)){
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
 seeding=false;
 // Each pass scans source squares in its current snapshot. Insertions are
 // immediately visible to later sources; only the worklist is deferred.
 let current=[...initial.values()];
 while(current.length){
  const pass=beginNativeWorklistPass(current,grid.index);
  schedule=(position)=>pass.addDestination(position);
  markChanged=()=>pass.markChanged();
  for(const position of current){
   for(const entry of stored.get(grid.index(position))?.values()??[]){
    if(entry.facts.acceptable&&entry.node.steps<limit-spent)expand(entry.node);
   }
  }
  const next=pass.finish(nativeExcluded,origin.position,occupied,p=>distances.distance(origin.position,p,false));
  if(!next.continuePasses)break;
  current=next.destinations;
 }
 const alternatives=new Map<number,ReachNode[]>();
 const bestPaths=new Map<number,ReachNode>();
 for(const [key,entries] of stored){
  const ordered=entries.values();
  const nodes=ordered.filter(e=>e.facts.acceptable).map(e=>e.node);
  if(nodes.length)alternatives.set(key,nodes);
  const best=remembered.get(key)?.entry;
  if(best?.facts.acceptable)bestPaths.set(key,best.node);
 }
 if(bloodLust){
  if(stationary)origin={...origin,probability:origin.probability*bloodLustFactor(origin.position)};
  for(const [key,best] of bestPaths){
   const factor=bloodLustFactor(best.position);
   if(factor===1)continue;
   const adjusted={...best,probability:best.probability*factor};
   bestPaths.set(key,adjusted);
   const paths=alternatives.get(key);
   if(paths?.includes(best))alternatives.set(key,paths.map(p=>p===best?adjusted:p));
  }
 }
 return {origin,alternatives,bestPaths,stationary};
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
 * Input order follows the native bucket and tree-bin model when produced by calculateReachAlternatives.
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

