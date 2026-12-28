import type {ComputationBudget} from './computation-budget.js';
import {coords,type Side} from '../../index.js';
import {legalPushSquares,planPush,type PushPlayer,type PushPlan} from '../../match/push.js';
import type {TacticalView} from '../paths.js';

export function enumerateCombatPushes(players:readonly PushPlayer[],attacker:number,defender:number,looseBall:number|null,carrier:number|null,limit=256,ledger?:ComputationBudget){
 if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError('Invalid push budget');
 const alternatives:{choices:readonly number[];follow:boolean;plan:PushPlan}[]=[];
 let checks=0,truncated=false;
 const a=players.find(p=>p.id===attacker),b=players.find(p=>p.id===defender);
 if(!a||!b||!a.standing||!b.standing||a.side===b.side)return {alternatives,checks,truncated};
 const take=()=>{if(checks>=limit||ledger&&!ledger.take('checks')){truncated=true;return false;}checks++;return true;};
 const visit=(from:number,p:PushPlayer,prefix:number[],seen:ReadonlySet<number>)=>{
  if(seen.has(p.id)||p.id===attacker)return;
  const nextSeen=new Set([...seen,p.id]);
  const options=legalPushSquares(from,p.cell,players);
  for(let i=0;i<options.length;i++){
   if(!take())return;
   const dest=options[i]!.cell,choices=[...prefix,i];
   const next=dest===null?undefined:players.find(q=>q.cell===dest);
   if(next){visit(p.cell,next,choices,nextSeen);if(truncated)return;continue;}
   for(const follow of [false,true]){
    if(!take())return;
    if(ledger&&!ledger.take('candidates')){truncated=true;return;}
    const plan=planPush(players,attacker,defender,choices,follow,looseBall,carrier);
    alternatives.push(Object.freeze({choices:Object.freeze(choices),follow,plan}));
   }
  }
 };
 visit(a.cell,b,[],new Set());
 return Object.freeze({alternatives:Object.freeze(alternatives),checks,truncated});
}

export function combatPushAlternatives(view:TacticalView,attacker:number,defender:number,limit=256,ledger?:ComputationBudget){
 const players=view.players.flatMap(p=>p.cell===null?[]:[{id:p.id,side:p.side,cell:p.cell,standing:p.status==='standing'}]);
 const ball=view.ball,carrier=ball.kind==='held'?ball.player:null;
 const loose=ball.kind==='loose'?ball.cell:null;
 if(ball.kind!=='held'&&ball.kind!=='loose')return {alternatives:[],checks:0,truncated:false,coverage:'unresolved-ball' as const};
 const result=enumerateCombatPushes(players,attacker,defender,loose,carrier,limit,ledger);
 const depth=(at:number)=>Math.abs(view.attackX-coords(at)[0]);
 const alternatives=result.alternatives.map(a=>{
  const steps=[...a.plan.steps,...(a.plan.follow?[a.plan.follow]:[])];
  const exits:[number[],number[]]=[[],[]];
  for(const s of steps)if(s.to===null){const p=players.find(p=>p.id===s.id)!;exits[p.side].push(p.id);}
  const carrierStep=steps.find(s=>s.id===carrier);
  const targetStep=steps.find(s=>s.id===defender)!;
  return Object.freeze({...a,chainLength:a.plan.steps.length,exits:Object.freeze(exits.map(ids=>Object.freeze(ids))),vacatedTarget:!a.follow,
   targetDepthChange:targetStep.to===null?null:depth(targetStep.from)-depth(targetStep.to),
   carrierDisplacement:carrierStep??null,ballResolutionRequired:a.plan.bounce.length>0||a.plan.crowdBall.length>0,
   conditional:true as const});
 });
 return Object.freeze({...result,alternatives:Object.freeze(alternatives),coverage:'push-geometry-only' as const});
}
