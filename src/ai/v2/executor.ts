import { coords, neighbors, SKILLS } from '../../index.js';
import type { Drive } from '../../match/drive.js';
import { eligible, type Path } from '../paths.js';
import type { OffensiveDecision } from './offense.js';

export type ExecutionResult = Readonly<{
  reason: 'completed' | 'invalidated' | 'blocked' | 'turnover' | 'score' | 'phase-change';
  steps: number;
}>;

// Initial V2 policy: use legal skill retries only. Team retries are deferred.
function settleMovement(d: Drive): void {
  for (let i=0; d.pending && i<2048; i++) {
    const p=d.pending;
    d.resolveFailure(p.roll<p.required && d.retryOptions().includes('skill') ? 'skill' : 'decline');
  }
  if(d.pending) throw new Error('V2: résolution réglementaire incomplète');
}

function validStep(d: Drive, path: Path, step: Path['steps'][number]): boolean {
  const p=d.player(path.player);
  if(p.cell===null) return false;
  const profile=p.player.profile;
  if(step.kind==='stand') return p.status==='prone' && p.spent===0 && profile.ma>=3;
  if(p.status!=='standing' || d.occupant(step.to)!==-1) return false;
  const limit=profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2);
  if(step.kind==='step') return p.spent<limit && neighbors(p.cell).includes(step.to);
  const [x,y]=coords(p.cell),[u,v]=coords(step.to);
  const distance=Math.max(Math.abs(x-u),Math.abs(y-v));
  return profile.skills.includes(SKILLS.Leap) && !p.leapUsed && p.spent+2<=limit && distance>=1 && distance<=2;
}

// Execute one activation only; caller owns turn termination and replanning.
export function executeOffensiveMove(d: Drive, decision: Extract<OffensiveDecision,{kind:'move'}>): ExecutionResult {
  const initial=d.tacticalView(), side=d.side, bonus=d.bonusActive, path=decision.path;
  let steps=0;
  const result=(reason:ExecutionResult['reason']):ExecutionResult=>({reason,steps});
  if(initial.blocked || initial.turnover || initial.activation || bonus) return result('blocked');
  const actor=initial.players.find(p=>p.id===path.player);
  if(!actor || !eligible(initial,actor) || !path.steps.length) return result('invalidated');
  const ball=initial.ball;
  if(ball.kind!=='loose' && !(ball.kind==='held' && ball.player===path.player)) return result('invalidated');
  // Validate the first step before consuming an activation.
  if(!validStep(d,path,path.steps[0]!)) return result('invalidated');
  d.begin(path.player,'move');
  let invalidated=false;
  for(const step of path.steps){
    if(d.scorer!==null || d.closed || d.turnover || d.side!==side || d.bonusActive!==bonus || d.tacticalView().blocked) break;
    const current=d.tacticalView();
    if(current.activation?.id!==path.player || !validStep(d,path,step)){invalidated=true;break;}
    const before=current.ball;
    if(step.kind==='stand') d.stand();
    else if(step.kind==='step') d.step(step.to);
    else d.leap(step.to);
    settleMovement(d);
    steps++;
    if(d.turnover || d.scorer!==null || d.closed || d.side!==side) break;
    const after=d.tacticalView(), p=d.player(path.player);
    if(step.kind!=='stand' && p.cell!==step.to){invalidated=true;break;}
    if(before.kind==='held' && !(after.ball.kind==='held' && after.ball.player===path.player)){invalidated=true;break;}
    if(before.kind==='loose' && after.ball.kind==='held' && after.ball.player!==path.player){invalidated=true;break;}
    if(before.kind==='loose' && after.ball.kind==='loose' && before.cell!==after.ball.cell){invalidated=true;break;}
    if(after.ball.kind!=='held' && after.ball.kind!=='loose'){invalidated=true;break;}
    if(after.ball.kind==='held' && after.ball.player===path.player && p.cell!==null && coords(p.cell)[0]===after.attackX) break;
  }
  if(d.activation?.id===path.player && !d.turnover && !d.closed && d.scorer===null && d.side===side && !d.tacticalView().blocked) d.finishAction();
  d.assertConsistent();
  if(d.scorer!==null) return result('score');
  if(d.turnover) return result('turnover');
  if(d.closed || d.side!==side || d.bonusActive!==bonus) return result('phase-change');
  if(d.tacticalView().blocked) return result('blocked');
  return result(invalidated || steps!==path.steps.length ? 'invalidated' : 'completed');
}
