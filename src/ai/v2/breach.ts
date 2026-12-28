import {coords,neighbors} from '../../index.js';
import {eligible,zones,SearchBudget,type TacticalView} from '../paths.js';

export type BreachTarget=Readonly<{
 target:number;
 cell:number;
 releasedCells:readonly number[];
 coverageReduction:number;
 adjacentToCarrier:boolean;
}>;

// A knockdown removes tackle zones, not occupancy. This is a geometric
// opportunity only: neither a legal block nor a successful route is assumed.
export function analyzeBreaches(view:TacticalView,budget:SearchBudget):readonly BreachTarget[]{
 if(view.blocked||view.turnover||view.activation||view.bonus||view.ball.kind!=='held')return [];
 const id=view.ball.player;
 const carrier=view.players.find(p=>p.id===id);
 if(!carrier||carrier.cell===null||carrier.status!=='standing'||!eligible(view,carrier))return [];
 const origin=carrier.cell;
 const distance=(at:number)=>Math.abs(coords(at)[0]-view.attackX);
 const [x,y]=coords(origin);
 const enemy=view.side===0?1:0;
 const reach=carrier.player.profile.ma;
 const occupied=new Set(view.players.flatMap(p=>p.cell===null?[]:[p.cell]));
 const targets:BreachTarget[]=[];
 const opponents=view.players.filter(p=>p.side===enemy&&p.status==='standing'&&p.cell!==null)
 .sort((a,b)=>{const [ax,ay]=coords(a.cell!),[bx,by]=coords(b.cell!);return Math.max(Math.abs(ax-x),Math.abs(ay-y))-Math.max(Math.abs(bx-x),Math.abs(by-y))||a.id-b.id;});
 for(const p of opponents){
  if(!budget.take())break;
  const cell=p.cell!;
  const relevant=neighbors(cell).filter(at=>{
   const [u,v]=coords(at);
   return !occupied.has(at)&&distance(at)<distance(origin)&&Math.max(Math.abs(u-x),Math.abs(v-y))<=reach;
  });
  const releasedCells:number[]=[];
  let coverageReduction=0;
  for(const at of relevant){
   if(!budget.take())break;
   const coverage=zones(view,enemy,at);
   if(coverage>0){coverageReduction++;if(coverage===1)releasedCells.push(at);}
  }
  if(coverageReduction>0)targets.push({target:p.id,cell,releasedCells:releasedCells.sort((a,b)=>a-b),coverageReduction,adjacentToCarrier:neighbors(origin).includes(cell)});
 }
 return targets.sort((a,b)=>b.releasedCells.length-a.releasedCells.length||b.coverageReduction-a.coverageReduction||a.target-b.target);
}
