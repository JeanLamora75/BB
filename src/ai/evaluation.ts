import {coords,neighbors} from '../index.js';
import {zones,type TacticalView,type Path} from './paths.js';
export const EVALUATION_VERSION='tactical-v2';
export const WEIGHTS=Object.freeze({touchdown:1000,recovery:180,progress:6,protection:5,pressure:7,approach:3,standing:8,turnover:90,movement:.25});
const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,v]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
const advance=(at:number,attackX:number)=>Math.abs(coords(at)[0]-attackX);
export type Evaluation={touchdown:number;recovery:number;progress:number;protection:number;pressure:number;approach:number;standing:number;risk:number;movement:number;total:number};
// Score conditional-success outcomes and penalize interruption. No dice or state mutation.
export function evaluatePath(v:TacticalView,p:Path):Evaluation{
 const unit=v.players.find(q=>q.id===p.player);
 if(!unit||unit.cell===null||unit.side!==v.side||!Number.isFinite(p.success)||p.success<0||p.success>1)throw new Error('Chemin invalide');
 const from=unit.cell,to=p.destination,enemy=v.side===0?1:0;
 const ball=v.ball;const held=ball.kind==='held'?v.players.find(q=>q.id===ball.player):undefined;
 const carrier=held?.id===p.player,ownCarrier=held?.side===v.side;
 const w=WEIGHTS;
 const touchdown=p.hasBall&&coords(to)[0]===v.attackX?w.touchdown:0;
 const recovery=p.hasBall&&!carrier&&v.ball.kind==='loose'?w.recovery:0;
 const progressOrigin=!carrier&&v.ball.kind==='loose'?v.ball.cell:from;
 const progress=p.hasBall?(advance(progressOrigin,v.attackX)-advance(to,v.attackX))*w.progress:0;
 const support=(at:number)=>v.players.filter(q=>q.id!==unit.id&&q.side===v.side&&q.status==='standing'&&q.cell!==null&&neighbors(at).includes(q.cell)).length;
 let protection=0,pressure=0,approach=0;
 if(p.hasBall)protection=(support(to)-support(from)-zones(v,enemy,to)+zones(v,enemy,from))*w.protection;
 else if(ownCarrier&&held?.cell!=null&&!carrier)protection=(Number(distance(to,held.cell)===1)-Number(unit.status==='standing'&&distance(from,held.cell)===1))*w.protection;
 if(held?.side===enemy&&held.cell!==null){
  pressure=(Number(distance(to,held.cell)===1)-Number(unit.status==='standing'&&distance(from,held.cell)===1))*w.pressure;
  approach=(distance(from,held.cell)-distance(to,held.cell))*w.approach;
 }else if(v.ball.kind==='loose'&&!p.hasBall)approach=(distance(from,v.ball.cell)-distance(to,v.ball.cell))*w.approach;
 const standing=unit.status==='prone'&&p.steps.some(s=>s.kind==='stand')?w.standing:0;
 const risk=(1-p.success)*w.turnover,movement=Math.max(0,p.spent-(v.activation?unit.spent:0))*w.movement;
 const total=p.success*(touchdown+recovery+progress+protection+pressure+approach+standing)-risk-movement;
 return {touchdown,recovery,progress,protection,pressure,approach,standing,risk,movement,total};
}
export function rankPaths(v:TacticalView,paths:readonly Path[]){
 return paths.map(path=>({path,evaluation:evaluatePath(v,path)})).sort((a,b)=>b.evaluation.total-a.evaluation.total||b.path.success-a.path.success||a.path.spent-b.path.spent||a.path.player-b.path.player||a.path.destination-b.path.destination);
}
