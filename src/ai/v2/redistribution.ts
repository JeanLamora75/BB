import {coords} from '../../index.js';
import {eligible,zones,SearchBudget,type TacticalView,type Path} from '../paths.js';
import {DecisionPathCache} from './path-cache.js';
import {tacticalRole} from './player-fit.js';

export type RedistributionOpportunity=Readonly<{receiver:number;advance:number;projectedGain:number;lateralShift:number;role:ReturnType<typeof tacticalRole>;route:Path}>;

// Conditional on successful reception. Only evaluate a still available receiver.
export function assessRedistribution(v:TacticalView,receiver:number,budget:SearchBudget,cache=new DecisionPathCache()):RedistributionOpportunity|null{
 if(v.blocked||v.turnover||v.activation||v.bonus||v.ball.kind!=='held')return null;
 const id=v.ball.player,carrier=v.players.find(p=>p.id===id),target=v.players.find(p=>p.id===receiver);
 if(!carrier||carrier.side!==v.side||carrier.cell===null||!eligible(v,carrier)||carrier.status!=='standing'||!target||target.id===id||target.cell===null||target.status!=='standing'||!eligible(v,target))return null;
 const enemy=v.side===0?1:0;
 if(zones(v,enemy,target.cell)>0)return null;
 const dist=(at:number)=>Math.abs(coords(at)[0]-v.attackX);
 const origin=carrier.cell,to=target.cell,advance=dist(origin)-dist(to);
 const projected:TacticalView={...v,ball:{kind:'held',player:receiver},players:v.players.map(p=>p.id===id?{...p,activated:true}:p)};
 const local=new SearchBudget(Math.floor(budget.remaining/2));
 const paths=cache.search(projected,receiver,local,true,'local');
 for(let n=0;n<local.used;n++)budget.take();
 let route:Path|null=null;
 for(const p of paths.paths){
  if(!budget.take())break;
  if(!p.hasBall||p.success!==1||dist(p.destination)>=dist(to)||zones(projected,enemy,p.destination)>0)continue;
  if(!route||dist(p.destination)<dist(route.destination)||dist(p.destination)===dist(route.destination)&&p.spent<route.spent)route=p;
 }
 if(!route)return null;
 const projectedGain=dist(origin)-dist(route.destination);
 if(projectedGain<=0)return null;
 return {receiver,advance,projectedGain,lateralShift:Math.abs(coords(origin)[1]-coords(to)[1]),role:tacticalRole(target),route};
}
