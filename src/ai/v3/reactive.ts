import {blockOutcome} from '../../match/block.js';
import {legalPushSquares} from '../../match/push.js';
import type {Drive} from '../../match/drive.js';
import type {ReactivePolicy} from './execution.js';

export const referenceReactivePolicy:ReactivePolicy={
 retry(d){
  const q=d.pending,options=d.retryOptions();
  if(!q||q.roll>=q.required)return 'decline';
  return options.includes('skill')?'skill':options.includes('team')?'team':'decline';
 },
 block(d){
  let pending=d.blockPending;if(!pending)throw new Error('Missing block');
  const v=d.tacticalView();
  const a=v.players.find(p=>p.id===d.activation?.id),b=v.players.find(p=>p.id===pending.target);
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
  const choices:number[]=[];
  if(outcomes[index]!.push){
   const players=v.players.flatMap(p=>p.cell===null?[]:[{id:p.id,side:p.side,cell:p.cell,standing:p.status==='standing'}]);
   const visited=new Set<number>();
   const chain=(from:number,id:number):boolean=>{
    if(visited.has(id)||id===a.id)return false;
    const target=players.find(p=>p.id===id);if(!target)return false;
    visited.add(id);
    const options=legalPushSquares(from,target.cell,players);
    for(let i=0;i<options.length;i++){
     const dest=options[i]!.cell;choices.push(i);
     const next=dest===null?undefined:players.find(p=>p.cell===dest);
     if(!next||chain(target.cell,next.id))return true;
     choices.pop();
    }
    visited.delete(id);return false;
   };
   if(!chain(a.cell,b.id))throw new Error('No legal push chain');
  }
  d.resolveBlock(pending.plan.chooser,index,choices,false);
 },
 interception(d){return [...d.interceptionOptions].sort((a,b)=>a-b)[0]??null;},
 bribe(){return false;}
};
