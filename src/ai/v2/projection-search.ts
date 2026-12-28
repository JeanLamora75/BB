import type {TurnClock} from '../../match/rules.js';
import type {Drive} from '../../match/drive.js';
import {ScriptedProjectionRng,ProjectionDrawRequired,ProjectionDrawLimit,type ScriptDraw} from '../../match/projection-rng.js';
export type ProjectionLimits=Readonly<{replays:number;drawsPerReplay:number;frontier:number}>;
type Branch=Readonly<{script:readonly ScriptDraw[];mass:number}>;
export function exploreProjection<T>(source:Drive,run:(fork:Drive,clock?:TurnClock)=>T,limits:ProjectionLimits,clockFactory?:()=>TurnClock){
 for(const n of [limits.replays,limits.drawsPerReplay,limits.frontier])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid projection limit');
 const root=source.forkForProjection(0);
 const queue:Branch[]=[{script:[],mass:1}];
 const outcomes:{probability:number;result:T}[]=[];
 let replays=0,frontierOmitted=0,drawOmitted=0,completed=0;
 while(queue.length&&replays<limits.replays){
  queue.sort((a,b)=>b.mass-a.mass);
  const branch=queue.shift()!;
  const rng=new ScriptedProjectionRng(branch.script,limits.drawsPerReplay);
  const clock=clockFactory?.();
  const fork=root.forkForProjection(0,rng,clock);
  replays++;
  try{
   const result=run(fork,clock);rng.assertConsumed();
   outcomes.push(Object.freeze({probability:branch.mass,result}));completed+=branch.mass;
  }catch(e){
   if(e instanceof ProjectionDrawLimit){drawOmitted+=branch.mass;continue;}
   if(!(e instanceof ProjectionDrawRequired))throw e;
   const mass=branch.mass/e.domain;
   const count=Math.min(e.domain,Math.max(0,limits.frontier-queue.length));
   for(let value=0;value<count;value++)queue.push({script:[...branch.script,{domain:e.domain,value}],mass});
   frontierOmitted+=(e.domain-count)*mass;
  }
 }
 const omitted=frontierOmitted+drawOmitted;
 const pending=queue.reduce((sum,b)=>sum+b.mass,0);
 return Object.freeze({outcomes:Object.freeze(outcomes),replays,completedMass:completed,omittedMass:omitted+pending,frontierOmittedMass:frontierOmitted,drawOmittedMass:drawOmitted,pendingMass:pending,complete:omitted===0&&queue.length===0});
}
