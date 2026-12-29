import {coords,cell,neighbors} from '../../index.js';
import {occupancy,type TacticalView} from '../paths.js';
import {analyzeReferenceContext,squareThreat} from './context.js';
import {type ReachMap,type ReachPath} from './reach.js';

export type MissionRole='carrier'|'pickup'|'protect'|'receive'|'pressure'|'cover';
export type Mission=Readonly<{actor:number;role:MissionRole;destination:number;success:number;reserved:boolean;exceptions:readonly ('block'|'receive')[]}>;
const safety=['contact','normal','one-gfi','extended','outside'] as const;
// Advisory assignments for this decision only. No candidate exclusion.
export function assignReferenceMissions(v:TacticalView,maps:ReadonlyMap<number,ReachMap>):readonly Mission[]{
 const c=analyzeReferenceContext(v),out:Mission[]=[],claimed=new Set<number>(),assigned=new Set<number>();
 if(c.anchor===null)return out;
 const anchor=c.anchor;
 const assign=(role:MissionRole,p:ReachPath,reserved=true)=>{
  out.push({actor:p.player,role,destination:p.destination,success:p.success,reserved,exceptions:['block','receive']});
  assigned.add(p.player);claimed.add(p.destination);
 };
 const paths=()=>[...maps.values()].flatMap(m=>m.paths).filter(p=>!assigned.has(p.player)&&!claimed.has(p.destination));
 const best=(candidates:ReachPath[])=>candidates.sort((a,b)=>b.success-a.success||a.spent-b.spent||a.player-b.player||a.destination-b.destination)[0];
 if(c.possession==='own'&&c.holder!==null){
  const carrier=maps.get(c.holder)?.paths.filter(p=>p.hasBall).sort((a,b)=>{
   const goal=(p:ReachPath)=>Math.abs(coords(p.destination)[0]-v.attackX);
   return Number(goal(b)===0)-Number(goal(a)===0)||b.success-a.success||goal(a)-goal(b)||a.spent-b.spent;
  })[0];
  if(carrier)assign('carrier',carrier);
 }else if(c.possession==='loose'){
  const pickup=best(paths().filter(p=>p.hasBall));
  if(pickup)assign('pickup',pickup);
 }
 if(c.possession==='own'||c.possession==='loose'){
  const protectionAnchor=out.find(m=>m.role==='carrier'||m.role==='pickup')?.destination??anchor;
  const [x,y]=coords(protectionAnchor);
  for(const [dx,dy] of [[-1,-1],[-1,1],[1,-1],[1,1]] as const){
   const a=x+dx,b=y+dy;if(a<0||a>=26||b<0||b>=15)continue;
   const at=cell(a,b),occupant=occupancy(v,at);
   if(occupant&&occupant.side===v.side&&occupant.status==='standing'){
    if(!assigned.has(occupant.id)){out.push({actor:occupant.id,role:'protect',destination:at,success:1,reserved:true,exceptions:['block','receive']});assigned.add(occupant.id);claimed.add(at);}
    continue;
   }
   const p=best(paths().filter(p=>p.destination===at&&!p.hasBall));if(p)assign('protect',p);
  }
  if(c.possession==='own'){
   const receiver=paths().filter(p=>!p.hasBall&&Math.abs(coords(p.destination)[0]-v.attackX)<Math.abs(x-v.attackX)).sort((a,b)=>safety.indexOf(squareThreat(v,b.destination,v.side))-safety.indexOf(squareThreat(v,a.destination,v.side))||b.success-a.success||Math.abs(coords(a.destination)[0]-v.attackX)-Math.abs(coords(b.destination)[0]-v.attackX)||a.player-b.player)[0];
   if(receiver)assign('receive',receiver);
  }
 }else if(c.possession==='opponent'){
  const pressure=best(paths().filter(p=>neighbors(anchor).includes(p.destination)));if(pressure)assign('pressure',pressure);
  const direction=v.attackX===25?-1:1;
  for(const at of neighbors(anchor).filter(at=>(coords(at)[0]-coords(anchor)[0])*direction>0)){
   const cover=best(paths().filter(p=>p.destination===at));if(cover)assign('cover',cover);
  }
 }
 return out;
}
