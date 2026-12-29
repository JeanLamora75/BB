import {coords,neighbors,SKILLS} from '../../index.js';
import {type TacticalView,eligible} from '../paths.js';

export type Possession='own'|'opponent'|'loose'|'unresolved';
export type ThreatLevel='contact'|'normal'|'one-gfi'|'extended'|'outside';
type Unit=TacticalView['players'][number];
export const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,w]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-w));};
// Geometric threat estimate, not a certificate of a legal blitz path.
export function squareThreat(v:TacticalView,at:number,side:TacticalView['side']):ThreatLevel{
 let best=4;
 for(const p of v.players){
  if(p.side===side||p.cell===null||(p.status!=='standing'&&p.status!=='prone'))continue;
  const d=distance(p.cell,at),stand=p.status==='prone'?3:0;
  if(p.status==='prone'&&p.player.profile.ma<3)continue;
  const cost=Math.max(0,d-1)+stand+1,ma=p.player.profile.ma;
  const level=p.status==='standing'&&d<=1?0:cost<=ma?1:cost===ma+1?2:cost<=ma+(p.player.profile.skills.includes(SKILLS.Sprint)?3:2)?3:4;
  best=Math.min(best,level);
 }
 return (['contact','normal','one-gfi','extended','outside'] as const)[best]!;
}
export function analyzeReferenceContext(v:TacticalView){
 const holderId=v.ball.kind==='held'?v.ball.player:null;
 const holder=v.players.find(p=>p.id===holderId);
 const possession:Possession=holder?(holder.side===v.side?'own':'opponent'):v.ball.kind==='loose'?'loose':'unresolved';
 const anchor=holder?.cell??(v.ball.kind==='loose'?v.ball.cell:null);
 const own=v.players.filter(p=>p.side===v.side&&p.cell!==null);
 const opponents=v.players.filter(p=>p.side!==v.side&&p.cell!==null);
 const remaining=v.match?.turnsPerHalf===undefined?null:Math.max(0,v.match.turnsPerHalf-v.match.turns[v.side]);
 const margin=v.match?v.match.score[v.side]-v.match.score[v.side===0?1:0]:null;
 const goalDistance=anchor===null?null:Math.abs(coords(anchor)[0]-(possession==='opponent'?25-v.attackX:v.attackX));
 const canThreatenScore=holder!==undefined&&holder.cell!==null&&goalDistance!==null&&
  (holder.status==='standing'||holder.status==='prone'&&holder.player.profile.ma>=3)&&
  goalDistance+(holder.status==='prone'?3:0)<=holder.player.profile.ma+(holder.player.profile.skills.includes(SKILLS.Sprint)?3:2);
 const near=(units:readonly Unit[])=>anchor===null?[]:units.filter(p=>p.cell!==null&&neighbors(anchor).includes(p.cell)).map(p=>p.id).sort((a,b)=>a-b);
 return {possession,holder:holder?.id??null,anchor,remaining,margin,goalDistance,canThreatenScore,
  ownNear:near(own),opponentsNear:near(opponents),eligible:own.filter(p=>eligible(v,p)).map(p=>p.id).sort((a,b)=>a-b),
  threat:anchor===null?null:squareThreat(v,anchor,holder?.side??v.side)};
}
