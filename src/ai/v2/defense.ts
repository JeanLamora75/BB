import { coords, neighbors, SKILLS } from '../../index.js';
import { zones, type TacticalView } from '../paths.js';
import { analyzeContext, scoringHorizon } from './context.js';

export type DefensiveThreat = Readonly<{
  carrierId: number;
  carrierCell: number;
  goalX: number;
  distance: number;
  opponentTurnsRemaining: number | null;
  optimisticHorizon: number | null;
  urgency: 'immediate' | 'within-half' | 'beyond-horizon' | 'unknown';
  adjacentDefenders: readonly number[];
  forwardCells: readonly number[];
  uncoveredForwardCells: readonly number[];
}>;

// Geometry only: no claim that an opponent can execute the optimistic route.
export function analyzeThreat(view: TacticalView): DefensiveThreat | null {
  const context=analyzeContext(view);
  if(context.possession!=='enemy') return null;
  const carrier=view.players.find(p=>p.id===context.carrierId);
  if(!carrier || carrier.cell===null) return null;
  const at=carrier.cell, goalX=view.attackX===25?0:25;
  const x=coords(at)[0], distance=Math.abs(x-goalX);
  const profile=carrier.player.profile;
  const movement=profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2);
  const optimisticHorizon=scoringHorizon(distance,movement,movement);
  const match=view.match;
  const opponentTurnsRemaining=match&&!view.bonus
    ? Math.max(0,(match.turnsPerHalf??8)-match.turns[carrier.side]) : null;
  const urgency=opponentTurnsRemaining===0?'beyond-horizon'
    : optimisticHorizon===null?'unknown'
    : optimisticHorizon<=1?'immediate'
    : opponentTurnsRemaining===null?'unknown'
    : optimisticHorizon<=opponentTurnsRemaining?'within-half':'beyond-horizon';
  const adjacentDefenders=view.players.filter(p=>p.side===view.side&&p.status==='standing'&&p.cell!==null&&neighbors(at).includes(p.cell)).map(p=>p.id).sort((a,b)=>a-b);
  const forwardCells=neighbors(at).filter(c=>Math.abs(coords(c)[0]-goalX)<distance).sort((a,b)=>a-b);
  const uncoveredForwardCells=forwardCells.filter(c=>zones(view,view.side,c)===0&&!view.players.some(p=>p.cell===c));
  return {carrierId:carrier.id,carrierCell:at,goalX,distance,opponentTurnsRemaining,optimisticHorizon,urgency,adjacentDefenders,forwardCells,uncoveredForwardCells};
}
