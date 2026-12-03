import { coords } from '../index.js';
import { supportPosition, carrierSafety, receivingPosition, offensiveUrgency } from './offense.js';
import { defensiveGain } from './defense.js';
import { assistGain } from './block-evaluation.js';
export const EVALUATION_VERSION = 'tactical-v7';
export const WEIGHTS = Object.freeze({ touchdown: 1000, recovery: 180, progress: 6, protection: 5, pressure: 7, approach: 3, standing: 8, turnover: 90, movement: .25 });
const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
const advance = (at, attackX) => Math.abs(coords(at)[0] - attackX);
// Score conditional-success outcomes and penalize interruption. No dice or state mutation.
export function evaluatePath(v, p) {
    const unit = v.players.find(q => q.id === p.player);
    if (!unit || unit.cell === null || unit.side !== v.side || !Number.isFinite(p.success) || p.success < 0 || p.success > 1)
        throw new Error('Chemin invalide');
    const from = unit.cell, to = p.destination, enemy = v.side === 0 ? 1 : 0;
    const ball = v.ball;
    const held = ball.kind === 'held' ? v.players.find(q => q.id === ball.player) : undefined;
    const carrier = held?.id === p.player, ownCarrier = held?.side === v.side;
    const w = WEIGHTS, urgency = offensiveUrgency(v);
    const touchdown = p.hasBall && coords(to)[0] === v.attackX ? w.touchdown : 0;
    const recovery = p.hasBall && !carrier && v.ball.kind === 'loose' ? w.recovery : 0;
    const progressOrigin = !carrier && v.ball.kind === 'loose' ? v.ball.cell : from;
    const progress = p.hasBall ? (advance(progressOrigin, v.attackX) - advance(to, v.attackX)) * w.progress * urgency.progress : 0;
    let protection = 0, receiving = 0, pressure = 0, coverage = 0, approach = 0;
    if (p.hasBall)
        protection = carrierSafety(v, unit, to) - carrierSafety(v, unit, from);
    else if (ownCarrier && held?.cell != null && !carrier) {
        protection = supportPosition(v, held, to) - (unit.status === 'standing' ? supportPosition(v, held, from) : 0);
        receiving = receivingPosition(v, unit, held, to) - (unit.status === 'standing' ? receivingPosition(v, unit, held, from) : 0);
    }
    if (held?.side === enemy && held.cell !== null) {
        const defense = defensiveGain(v, unit, held, to);
        pressure = defense.pressure;
        coverage = defense.coverage;
        approach = defense.approach;
    }
    else if (v.ball.kind === 'loose' && !p.hasBall)
        approach = (distance(from, v.ball.cell) - distance(to, v.ball.cell)) * w.approach;
    const assist = !p.hasBall && v.ball.kind === 'held' ? assistGain(v, unit.id, to) * (ownCarrier && !held?.activated ? 0.5 : 1) : 0;
    const standing = unit.status === 'prone' && p.steps.some(s => s.kind === 'stand') ? w.standing : 0;
    const risk = (1 - p.success) * w.turnover * (p.hasBall ? urgency.risk : 1), movement = Math.max(0, p.spent - (v.activation ? unit.spent : 0)) * w.movement;
    const total = p.success * (touchdown + recovery + progress + protection + receiving + pressure + coverage + assist + approach + standing) - risk - movement;
    return { touchdown, recovery, progress, protection, receiving, pressure, coverage, assist, approach, standing, risk, movement, total };
}
export function rankPaths(v, paths) {
    return paths.map(path => ({ path, evaluation: evaluatePath(v, path) })).sort((a, b) => b.evaluation.total - a.evaluation.total || b.path.success - a.path.success || a.path.spent - b.path.spent || a.path.player - b.path.player || a.path.destination - b.path.destination);
}
