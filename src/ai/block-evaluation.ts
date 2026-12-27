import {neighbors} from '../index.js';
import {blockPlan,blockOutcome,type BlockFace} from '../match/block.js';
import {eligible,type TacticalView} from './paths.js';
import {tacticalCoefficient,turnoverCoefficient} from './tactics.js';
const FACE:readonly BlockFace[]=[0,1,2,2,3,4];
export const blockPlayers=(v:TacticalView)=>v.players.map(p=>({id:p.id,side:p.side,cell:p.cell,standing:p.status==='standing',tackle:p.status==='standing',strength:p.player.profile.st,skills:p.player.profile.skills}));
export function faceValue(v:TacticalView,a:number,b:number,f:BlockFace):number{
 const p=v.players.find(q=>q.id===a)!,q=v.players.find(q=>q.id===b)!;
 const o=blockOutcome(f,p.player.profile.skills,q.player.profile.skills);
 const tactic=v.match?.tactic;
 const targetCarrier=v.ball.kind==='held'&&v.ball.player===b;
 const aggression=tacticalCoefficient(tactic,'aggression');
 return (o.defenderDown?18*aggression+(targetCarrier?65:0):0)+(o.push?3*aggression:0)-(o.attackerDown?(90+(v.ball.kind==='held'&&v.ball.player===a?65:0))*turnoverCoefficient(tactic):0);
}
export function expectedBlock(v:TacticalView,a:number,b:number):number{
 const plan=blockPlan(blockPlayers(v),a,b),values=FACE.map(f=>faceValue(v,a,b,f));let total=0,count=0;
 const visit=(left:number,current:number)=>{if(!left){total+=current;count++;return;}for(const value of values)visit(left-1,plan.chooser===v.side?Math.max(current,value):Math.min(current,value));};
 visit(plan.dice,plan.chooser===v.side?-Infinity:Infinity);return total/count;
}

// Evaluate a support move by the best improvement to an available teammate's legal block.
// Do not reward already-used blockers or count several hypothetical blocks as certain.
export function assistGain(v:TacticalView,id:number,to:number):number{
 const unit=v.players.find(p=>p.id===id);
 if(!unit||unit.cell===null||!eligible(v,unit)||v.ball.kind==='held'&&v.ball.player===id)return 0;
 const from=unit.cell;
 const enemies=v.players.filter(p=>p.side!==v.side&&p.status==='standing'&&p.cell!==null&&(neighbors(to).includes(p.cell)||neighbors(from).includes(p.cell)));
 if(!enemies.length)return 0;
 const projected:TacticalView={...v,players:v.players.map(p=>p.id===id?{...p,cell:to,status:'standing' as const}:p)};
 let best=0;
 for(const target of enemies)for(const actor of v.players){
  if(actor.id===id||actor.status!=='standing'||actor.cell===null||!eligible(v,actor)||!neighbors(actor.cell).includes(target.cell!))continue;
  const before=expectedBlock(v,actor.id,target.id),after=expectedBlock(projected,actor.id,target.id);
  if(after>0)best=Math.max(best,after-Math.max(0,before));
 }
 return Math.min(35,best*.85);
}
