import {coords,neighbors,SKILLS} from '../../index.js';
import {movementCheck,agilitySuccess} from '../../match/rules.js';
import {eligible,occupancy,zones,type TacticalView,type MoveStep} from '../paths.js';

export type ReachPath=Readonly<{player:number;destination:number;steps:readonly MoveStep[];spent:number;success:number;hasBall:boolean;leapUsed:boolean;dodgeCredit:boolean}>;
type Node=ReachPath;
const chance=(threshold:number)=>(7-threshold)/6;
const key=(n:Node)=>[n.destination,n.hasBall,n.leapUsed,n.dodgeCredit].join(':');
const dominates=(a:Node,b:Node)=>a.spent<=b.spent&&a.success>=b.success;
// Fixed board, conditional successful movement, no team rerolls. Retain
// nondominated movement cost / probability labels per remaining skill state.
export function buildReach(v:TacticalView,id:number){
 const p=v.players.find(q=>q.id===id);
 const empty=()=>({player:id,paths:[] as ReachPath[],expanded:0});
 if(!p||!eligible(v,p)||p.cell===null||v.activation?.action==='block')return empty();
 const profile=p.player.profile,enemy=p.side===0?1:0,sprint=profile.skills.includes(SKILLS.Sprint),limit=profile.ma+(sprint?3:2);
 const initial=v.activation?p.spent:0,standing=p.status==='standing';
 if(!standing&&(profile.ma<3||initial!==0))return empty();
 const start:Node={player:id,destination:p.cell,steps:standing?[]:[{kind:'stand'}],spent:initial+(standing?0:3),success:1,hasBall:v.ball.kind==='held'&&v.ball.player===id,leapUsed:Boolean(v.activation&&p.leapUsed),dodgeCredit:profile.skills.includes(SKILLS.Dodge)&&!(v.activation&&p.dodgeUsed)};
 const labels=new Map<string,Node[]>(),queue:Node[]=[];
 const admit=(n:Node)=>{
  const k=key(n),prior=labels.get(k)??[];
  if(prior.some(a=>dominates(a,n)))return;
  labels.set(k,[...prior.filter(a=>!dominates(n,a)),n]);queue.push(n);
 };
 admit(start);let expanded=0;
 for(let i=0;i<queue.length;i++){
  const n=queue[i]!;
  if(!labels.get(key(n))?.includes(n))continue;
  expanded++;
  if(n.spent>=limit||n.hasBall&&coords(n.destination)[0]===v.attackX)continue;
  const add=(to:number,cost:number,prob:number,leap:boolean,dodgeCredit:boolean)=>{
   if(occupancy(v,to,id)||n.spent+cost>limit)return;
   let hasBall=n.hasBall;
   if(!v.bonus&&!hasBall&&v.ball.kind==='loose'&&v.ball.cell===to){
    let req=2;while(req<6&&!agilitySuccess(profile.ag,req,1-zones(v,enemy,to)-(v.weather==='rain'?1:0)))req++;
    const c=chance(req);prob*=profile.skills.includes(SKILLS.SureHands)?1-(1-c)**2:c;hasBall=true;
   }
   admit({player:id,destination:to,steps:[...n.steps,{kind:leap?'leap':'step',to}],spent:n.spent+cost,success:n.success*prob,hasBall,leapUsed:n.leapUsed||leap,dodgeCredit});
  };
  for(const to of neighbors(n.destination)){
   const c=movementCheck(profile.ag,zones(v,enemy,n.destination),zones(v,enemy,to),n.spent,profile.ma,sprint,v.weather);
   const d=c.dodge===null?1:chance(c.dodge);
   add(to,1,(c.dodge!==null&&n.dodgeCredit?1-(1-d)**2:d)*(c.gfi===null?1:chance(c.gfi)),false,n.dodgeCredit&&c.dodge===null);
  }
  if(!n.leapUsed&&profile.skills.includes(SKILLS.Leap)&&n.spent+2<=limit){
   const targets=new Set(neighbors(n.destination).flatMap(c=>[c,...neighbors(c)]));targets.delete(n.destination);
   const extra=Math.max(0,n.spent+2-profile.ma)-Math.max(0,n.spent-profile.ma);
   const prob=chance(Math.max(2,Math.min(6,7-profile.ag)))*chance(v.weather==='blizzard'?3:2)**extra;
   for(const to of [...targets].sort((a,b)=>a-b))add(to,2,prob,true,n.dodgeCredit);
  }
 }
 const paths=[...labels.values()].flat().sort((a,b)=>a.destination-b.destination||a.spent-b.spent||b.success-a.success||Number(a.leapUsed)-Number(b.leapUsed)||Number(b.dodgeCredit)-Number(a.dodgeCredit));
 return {player:id,paths,expanded};
}
// One map per eligible actor for this decision; discard after real execution.
export function buildDecisionReach(v:TacticalView){
 return new Map([...v.players].filter(p=>eligible(v,p)).sort((a,b)=>a.id-b.id).map(p=>[p.id,buildReach(v,p.id)]));
}

export type ReachMap=ReturnType<typeof buildReach>;
// All nondominated variants remain available to every action family.
export function reachAt(map:ReachMap,destination:number):readonly ReachPath[]{
 return map.paths.filter(p=>p.destination===destination);
}
// Conditional probability of reaching the block roll, not winning it.
export function blitzApproach(v:TacticalView,path:ReachPath,target:number){
 const p=v.players.find(q=>q.id===path.player),q=v.players.find(q=>q.id===target);
 if(!p||!q||!eligible(v,p)||q.side===p.side||q.status!=='standing'||q.cell===null||
  !neighbors(path.destination).includes(q.cell)||v.used.includes('blitz')||v.activation||
  path.hasBall&&coords(path.destination)[0]===v.attackX)return null;
 const profile=p.player.profile,sprint=profile.skills.includes(SKILLS.Sprint);
 if(path.spent>=profile.ma+(sprint?3:2))return null;
 const gfi=movementCheck(profile.ag,0,0,path.spent,profile.ma,sprint,v.weather).gfi;
 return {cost:path.spent+1,gfi,success:path.success*(gfi===null?1:chance(gfi))};
}
