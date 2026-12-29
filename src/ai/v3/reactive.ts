import {SKILLS} from '../../index.js';
import {interceptionThreshold} from '../../match/pass.js';
import {blockOutcome} from '../../match/block.js';
import {legalPushSquares,planPush} from '../../match/push.js';
import {distance,squareThreat} from './context.js';
import type {Drive} from '../../match/drive.js';
import type {ReactivePolicy} from './execution.js';

export function referencePolicyForMatch(match:import('../paths.js').MatchContext):ReactivePolicy{
 return {...referenceReactivePolicy,retry(d){
  const q=d.pending,options=d.retryOptions();
  if(!q||q.roll>=q.required)return 'decline';
  if(options.includes('skill'))return 'skill';
  if(!options.includes('team'))return 'decline';
  const v=d.tacticalView(),p=d.player(q.player);
  const ball=v.ball.kind==='loose'?v.ball.cell:v.ball.kind==='held'?v.players.find(u=>u.id===(v.ball as {player:number}).player)?.cell:null;
  const critical=q.check==='pickup'||q.check==='catch'||q.check==='pass'||v.ball.kind==='held'&&v.ball.player===p.id||ball!=null&&distance(q.destination,ball)<=1;
  const remaining=match.turnsPerHalf===undefined?null:Math.max(0,match.turnsPerHalf-match.turns[p.side]);
  return critical||remaining===null||d.rerolls[p.side]>remaining?'team':'decline';
 }};
}

export const referenceReactivePolicy:ReactivePolicy={
 retry(d){
  const q=d.pending,options=d.retryOptions();
  if(!q||q.roll>=q.required)return 'decline';
  return options.includes('skill')?'skill':options.includes('team')?'team':'decline';
 },
 block(d){
  let pending=d.blockPending;if(!pending)throw new Error('Missing block');
  const v=d.tacticalView();
  const targetId=pending.target;
  const a=v.players.find(p=>p.id===d.activation?.id),b=v.players.find(p=>p.id===targetId);
  if(!a||!b||a.cell===null||b.cell===null)throw new Error('Missing combat actors');
  const outcomesFor=(faces:NonNullable<Drive['blockPending']>['faces'])=>faces.map(f=>blockOutcome(f,a.player.profile.skills,b.player.profile.skills));
  let outcomes=outcomesFor(pending.faces);
  const rank=(o:typeof outcomes[number])=>o.attackerDown?-10:o.defenderDown?3:o.push?1:0;
  let index=0;
  for(let i=1;i<outcomes.length;i++)if(pending.plan.chooser===v.side?rank(outcomes[i]!)>rank(outcomes[index]!):rank(outcomes[i]!)<rank(outcomes[index]!))index=i;
  // Spend a team reroll to avert a forced turnover, not merely to improve damage.
  if(outcomes[index]!.attackerDown&&!pending.retried&&v.teamRerollAvailable){
   d.rerollBlock();pending=d.blockPending!;outcomes=outcomesFor(pending.faces);index=0;
   for(let i=1;i<outcomes.length;i++)if(pending.plan.chooser===v.side?rank(outcomes[i]!)>rank(outcomes[index]!):rank(outcomes[i]!)<rank(outcomes[index]!))index=i;
  }
  let choices:number[]=[],follow=false;
  if(outcomes[index]!.push){
   const players=v.players.flatMap(p=>p.cell===null?[]:[{id:p.id,side:p.side,cell:p.cell,standing:p.status==='standing'}]);
   const carrier=v.ball.kind==='held'?v.ball.player:null,loose=v.ball.kind==='loose'?v.ball.cell:null;
   const visited=new Set<number>(),chainChoices:number[]=[];
   let best=-Infinity;
   const consider=()=>{
    for(const pursuit of outcomes[index]!.attackerDown?[false]:[false,true]){
     const plan=planPush(players,a.id,b.id,chainChoices,pursuit,loose,carrier);
     const moves=[...plan.steps,...(plan.follow?[plan.follow]:[])];
     const board=v.players.map(p=>{
      const move=moves.find(m=>m.id===p.id);
      return {...p,cell:move?move.to:p.cell,status:move?.to===null?'reserve' as const:p.id===b.id&&outcomes[index]!.defenderDown||p.id===a.id&&outcomes[index]!.attackerDown?'prone' as const:p.status};
     });
     const next={...v,players:board};
     let score=0;
     for(const m of plan.steps)if(m.to===null){const p=players.find(p=>p.id===m.id)!;score+=(p.side===v.side?-1:1)*(m.id===carrier?4:1);}
     const holder=board.find(p=>p.id===carrier),before=v.players.find(p=>p.id===carrier);
     if(holder&&before&&holder.cell!==null&&before.cell!==null){
      const safety={contact:0,normal:1,'one-gfi':2,extended:3,outside:4};
      score+=(holder.side===v.side?1:-1)*.25*(safety[squareThreat(next,holder.cell,holder.side)]-safety[squareThreat(v,before.cell,before.side)]);
      if(holder.side!==v.side&&!outcomes[index]!.attackerDown){const actor=board.find(p=>p.id===a.id)!;if(actor.cell!==null)score+=.1*(distance(a.cell!,holder.cell)-distance(actor.cell,holder.cell));}
     }
     if(score>best){best=score;choices=[...chainChoices];follow=pursuit;}
    }
   };
   const chain=(from:number,id:number):void=>{
    if(visited.has(id)||id===a.id)return;
    const target=players.find(p=>p.id===id);if(!target)return;
    visited.add(id);
    const options=legalPushSquares(from,target.cell,players);
    for(let i=0;i<options.length;i++){
     const dest=options[i]!.cell;chainChoices.push(i);
     const next=dest===null?undefined:players.find(p=>p.cell===dest);
     if(!next)consider();else chain(target.cell,next.id);
     chainChoices.pop();
    }
    visited.delete(id);
   };
   chain(a.cell,b.id);
   if(!Number.isFinite(best))throw new Error('No legal push chain');
  }
  d.resolveBlock(pending.plan.chooser,index,choices,follow);
 },
 interception(d){
  let best:number|null=null,probability=-1;
  for(const id of [...d.interceptionOptions].sort((a,b)=>a-b)){
   const p=d.player(id);if(p.cell===null)continue;
   const profile=p.player.profile;
   const required=interceptionThreshold(profile.ag,d.zone(p.side===0?1:0,p.cell),d.weather);
   const chance=(7-required)/6;
   const success=profile.skills.includes(SKILLS.Catch)?1-(1-chance)**2:chance;
   if(success>probability){best=id;probability=success;}
  }
  return best;
 },
 bribe(d){
  // An ejection otherwise guarantees a turnover; preserve the activation sequence.
  const id=d.foulPending;
  return id!==null&&d.bribes[d.player(id).side]>0;
 }
};
