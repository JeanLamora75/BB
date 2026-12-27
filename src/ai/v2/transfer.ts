import {receiverReach} from './player-fit.js';
import {coords,neighbors,SKILLS} from '../../index.js';
import {catchThreshold} from '../../match/ball.js';
import {historicalPassRange,passThreshold,interceptionCandidates,HISTORICAL_PASS_CHART} from '../../match/pass.js';
import {eligible,zones,type TacticalView,type Path,SearchBudget} from '../paths.js';
export type TransferDecision=({kind:'pass'}|{kind:'handoff'})&{intention:'ADVANCE_BALL';player:number;target:number;success:number;advance:number};
const chance=(n:number,retry:boolean)=>{const p=Math.max(0,Math.min(1,(7-n)/6));return retry?1-(1-p)**2:p;};
export function chooseTransfer(v:TacticalView,budget:SearchBudget,direct?:Path):TransferDecision|null{
 if(v.blocked||v.turnover||v.activation||v.bonus||v.ball.kind!=='held')return null;
 const id=v.ball.player,a=v.players.find(p=>p.id===id);
 if(!a||!eligible(v,a)||a.status!=='standing'||a.cell===null)return null;
 const from=a.cell,enemy=v.side===0?1:0,dist=(c:number)=>Math.abs(coords(c)[0]-v.attackX);
 let best:TransferDecision|null=null,bestValue=-Infinity;
 for(const b of v.players.filter(p=>p.id!==id&&p.side===v.side&&p.status==='standing'&&p.cell!==null).sort((a,b)=>a.id-b.id)){
  if(!budget.take())break;
  const to=b.cell!,advance=dist(from)-dist(to);
  if(advance<1||zones(v,enemy,to)>0||direct&&dist(to)>=dist(direct.destination))continue;
  const receive=chance(catchThreshold(b.player.profile.ag,zones(v,enemy,to),v.weather,true),b.player.profile.skills.includes(SKILLS.Catch));
  const options:TransferDecision[]=[];
  if(!v.used.includes('handoff')&&neighbors(from).includes(to))options.push({kind:'handoff',intention:'ADVANCE_BALL',player:id,target:b.id,success:receive,advance});
  const range=historicalPassRange(from,to);
  if(!v.used.includes('pass')&&range!==null&&!(v.weather==='blizzard'&&(range==='long'||range==='bomb'))&&interceptionCandidates(from,to,v.side,v.players.map(p=>({id:p.id,side:p.side,cell:p.cell,tackle:p.status==='standing'})),HISTORICAL_PASS_CHART.interceptionWidth).length===0){
   options.push({kind:'pass',intention:'ADVANCE_BALL',player:id,target:b.id,success:receive*chance(passThreshold(a.player.profile.ag,range,zones(v,enemy,from),v.weather),a.player.profile.skills.includes(SKILLS.Pass)),advance});
  }
  for(const o of options){const value=(o.advance+0.5*receiverReach(v,b))*o.success;if(o.success>=0.75&&(!direct||o.success>=direct.success)&&value>bestValue){best=o;bestValue=value;}}
 }
 return best;
}
