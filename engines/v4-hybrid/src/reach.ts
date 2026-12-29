import {potentiallyBestPath,type NativeStoredPath} from "./drefsante-path-policy.js";
import {onPitch,type MatchState,type Position,type Player} from "./state.js";
import {prepareReachGrid} from "./reach-grid.js";
export type ReachNode=Readonly<{position:Position;steps:number;probability:number;previous:ReachNode|null}>;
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

/** Ordinary movement subset of Drefsante's length/probability alternatives.
 * Keep the best simple path per length and discard dominated alternatives.
 * Jump availability and native acceptability predicates are not yet modeled.
 */
export function calculateReachAlternatives(match:MatchState,player:Player,options:{spent?:number;blizzard?:boolean}={}){
 const grid=prepareReachGrid(match,player,options.blizzard);
 const spent=options.spent??0,limit=player.ma+(player.skills.includes("Sprint")?3:2);
 if(!Number.isInteger(spent)||spent<0||spent>limit)throw new Error("invalid movement spent");
 const origin:ReachNode={position:{...player.position!},steps:0,probability:1,previous:null};
 type Entry={node:ReachNode;facts:NativeStoredPath};
 const stored=new Map<number,Entry[]>();
 const originKey=grid.index(origin.position);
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
    if(key===originKey)continue;
    let visited=false;
    for(let n:ReachNode|null=node;n;n=n.previous)if(grid.index(n.position)===key){visited=true;break;}
    if(visited)continue;
    const probability=node.probability*grid.stepProbability(node.position,position,spent+step);
    if(probability<=0||probability<=(layer.get(key)?.probability??0))continue;
    layer.set(key,{position,steps:step+1,probability,previous:node});
   }
  }
  frontier=[];
  for(const [key,node] of layer){
   const entries=stored.get(key)??[];
   const facts={sizeWithLeap:node.steps,probability:node.probability,containsLeap:false};
   const result=potentiallyBestPath(facts,entries.map(e=>e.facts));
   const updated=entries.map((e,i)=>({node:e.node,facts:result.paths[i]!}));
   if(result.accepted){
    updated.push({node,facts:{...facts,acceptable:true,best:false}});
    frontier.push(node);
   }
   const acceptable=updated.filter(e=>e.facts.acceptable);
   const best=describeReachAlternatives(acceptable.map(e=>e.node))?.best;
   for(const e of updated)e.facts.best=e.facts.acceptable&&e.node===best;
   stored.set(key,updated);
  }
 }
 const alternatives=new Map<number,ReachNode[]>();
 for(const [key,entries] of stored){
  const nodes=entries.filter(e=>e.facts.acceptable).map(e=>e.node);
  if(nodes.length)alternatives.set(key,nodes);
 }
 return {origin,alternatives};
}
export type ReachDestinationPaths=Readonly<{
 best:ReachNode;
 alternatives:readonly ReachNode[];
}>;
/** Separate best from retained length/probability alternatives.
 * Native Drefsante acceptability beyond ordinary movement is pending.
 */
export function describeReachAlternatives(nodes:readonly ReachNode[]):ReachDestinationPaths|undefined{
 if(!nodes.length)return undefined;
 let best=nodes[0]!;
 for(const node of nodes){
  if(node.probability>best.probability||
   (node.probability===best.probability&&node.steps<best.steps))best=node;
 }
 return {best,alternatives:nodes.filter(node=>node!==best)};
}
