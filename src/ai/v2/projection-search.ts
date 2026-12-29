import type {TurnClock} from '../../match/rules.js';
import type {Drive} from '../../match/drive.js';
import {ScriptedProjectionRng,ProjectionDrawRequired,ProjectionDrawLimit,type ScriptDraw} from '../../match/projection-rng.js';
export type ProjectionLimits=Readonly<{replays:number;drawsPerReplay:number;frontier:number;draws?:number}>;
type Branch=Readonly<{script:readonly ScriptDraw[];mass:number}>;
// Stable max heap: equal masses retain insertion order, as in the original stable sort.
export class ProjectionFrontier<T extends {mass:number}> {
 private heap:{item:T;order:number}[]=[];
 private sequence=0;
 get length(){return this.heap.length;}
 private before(a:{item:T;order:number},b:{item:T;order:number}){return a.item.mass>b.item.mass||a.item.mass===b.item.mass&&a.order<b.order;}
 push(item:T){
  const entry={item,order:this.sequence++};let i=this.heap.length;this.heap.push(entry);
  while(i>0){const p=Math.floor((i-1)/2);if(!this.before(entry,this.heap[p]!))break;this.heap[i]=this.heap[p]!;i=p;}
  this.heap[i]=entry;
 }
 pop():T|undefined{
  const first=this.heap[0],last=this.heap.pop();if(!first||!last)return undefined;
  if(this.heap.length){let i=0;while(i*2+1<this.heap.length){let c=i*2+1;if(c+1<this.heap.length&&this.before(this.heap[c+1]!,this.heap[c]!))c++;if(!this.before(this.heap[c]!,last))break;this.heap[i]=this.heap[c]!;i=c;}this.heap[i]=last;}
  return first.item;
 }
 mass(){return this.heap.reduce((sum,e)=>sum+e.item.mass,0);}
}
export function exploreProjection<T>(source:Drive,run:(fork:Drive,clock?:TurnClock)=>T,limits:ProjectionLimits,clockFactory?:()=>TurnClock,outcomeKey?:(result:T)=>string|null,consume?:(result:T,probability:number)=>void){
 for(const n of [limits.replays,limits.drawsPerReplay,limits.frontier,limits.draws??0])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid projection limit');
 const root=source.forkForProjection(0);
 const queue=new ProjectionFrontier<Branch>();queue.push({script:[],mass:1});
 const outcomes:{probability:number;result:T}[]=[];
 const indices=new Map<string,number>();
 let draws=0,replays=0,frontierOmitted=0,drawOmitted=0,completed=0;
 while(queue.length&&replays<limits.replays){
  const branch=queue.pop()!;
  const rng=new ScriptedProjectionRng(branch.script,Math.min(limits.drawsPerReplay,(limits.draws??Number.MAX_SAFE_INTEGER)-draws));
  const clock=clockFactory?.();
  const fork=root.forkForProjection(0,rng,clock);
  replays++;
  try{
   const result=run(fork,clock);rng.assertConsumed();
   if(consume)consume(result,branch.mass);
   else {
   const key=outcomeKey?.(result)??null,index=key===null?undefined:indices.get(key);
   if(index===undefined){
    if(key!==null)indices.set(key,outcomes.length);
    outcomes.push(Object.freeze({probability:branch.mass,result}));
   }else{
    const prior=outcomes[index]!;
    outcomes[index]=Object.freeze({probability:prior.probability+branch.mass,result:prior.result});
   }
   }
   completed+=branch.mass;
  }catch(e){
   if(e instanceof ProjectionDrawLimit){drawOmitted+=branch.mass;continue;}
   if(!(e instanceof ProjectionDrawRequired))throw e;
   const mass=branch.mass/e.domain;
   const count=Math.min(e.domain,Math.max(0,limits.frontier-queue.length));
   for(let value=0;value<count;value++)queue.push({script:[...branch.script,{domain:e.domain,value}],mass});
   frontierOmitted+=(e.domain-count)*mass;
  }finally{draws+=rng.consumedDraws;}
 }
 const omitted=frontierOmitted+drawOmitted;
 const pending=queue.mass();
 return Object.freeze({outcomes:Object.freeze(outcomes),replays,draws,completedMass:completed,omittedMass:omitted+pending,frontierOmittedMass:frontierOmitted,drawOmittedMass:drawOmitted,pendingMass:pending,complete:omitted===0&&queue.length===0});
}
