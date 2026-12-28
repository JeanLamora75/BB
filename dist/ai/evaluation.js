import { coords, SKILLS } from '../index.js';
import { agilitySuccess } from '../match/rules.js';
import { occupancy, zones } from './paths.js';
import { supportPosition, carrierSafety, carrierThreat, OFFENSE_EXPERIMENT, receivingPosition, offensiveUrgency, offensiveLaneGain } from './offense.js';
import { defensiveGain } from './defense.js';
import { assistGain } from './block-evaluation.js';
import { tacticalCoefficient, turnoverCoefficient } from './tactics.js';
export const EVALUATION_VERSION = 'tactical-v18';
export const WEIGHTS = Object.freeze({ touchdown: 1000, recovery: 180, progress: 6, protection: 5, pressure: 7, approach: 3, standing: 8, turnover: 90, movement: .25 });
const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
const advance = (at, attackX) => Math.abs(coords(at)[0] - attackX);
// Prefer safe possession after pickup and useful cover around a loose ball.
export function recoverySupport(v, id, at) {
    if (!v.match?.tactic || v.bonus || v.ball.kind !== 'loose')
        return 0;
    const ball = v.ball.cell, enemy = v.side === 0 ? 1 : 0;
    const unit = v.players.find(p => p.id === id);
    if (!unit || unit.cell === null)
        return 0;
    const threats = zones(v, enemy, ball);
    const nearby = v.players.filter(p => p.side === enemy && p.status === 'standing' && p.cell !== null && distance(p.cell, ball) === 2);
    if (!threats && !nearby.length)
        return 0;
    const cover = v.players.filter(p => p.id !== id && p.side === v.side && p.status === 'standing' && p.cell !== null && distance(p.cell, ball) === 1).length;
    if (distance(at, ball) !== 1)
        return 0;
    const base = threats ? 8 : 4;
    const screened = nearby.filter(p => distance(p.cell, at) === 1 && !v.players.some(q => q.id !== id && q.side === v.side && q.status === 'standing' && q.cell !== null && distance(q.cell, p.cell) === 1)).length;
    return Math.max(0, base - 3 * cover) + Math.min(4, 2 * screened) - 2 * zones(v, enemy, at);
}
// Bounded local lookahead: free forward squares, not a second path search.
export function forwardLane(v, id, at) {
    if (!v.match?.tactic || v.bonus)
        return 0;
    const [x, y] = coords(at), dir = v.attackX === 25 ? 1 : -1, enemy = v.side === 0 ? 1 : 0;
    const next = x + dir;
    if (next < 0 || next > 25)
        return 0;
    let best = 0;
    for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy > 14)
            continue;
        const cell = yy * 26 + next;
        if (occupancy(v, cell, id))
            continue;
        best = Math.max(best, Math.max(0, 6 - 2 * zones(v, enemy, cell) - Math.abs(dy)));
    }
    return best;
}
// Value the remaining activation opportunities without changing dice probabilities.
export function contextualTurnoverCost(v, actorId) {
    if (!v.match?.tactic || v.bonus)
        return 1;
    const remaining = v.players.filter(p => p.id !== actorId && p.side === v.side && p.cell !== null && !p.activated && (p.status === 'standing' || p.status === 'prone')).length;
    return .8 + .06 * Math.min(10, remaining);
}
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
    if (OFFENSE_EXPERIMENT.protection && carrier && p.hasBall && v.match?.tactic && !v.bonus && p.success === 1 && advance(to, v.attackX) < advance(from, v.attackX) && !carrierThreat(v, to) && protection < 0)
        protection = 0;
    if (recovery && v.match?.tactic && !v.bonus) {
        protection += Math.max(-12, Math.min(12, carrierSafety(v, unit, to)));
        const threats = v.players.filter(q => q.side === enemy && q.status === 'standing' && q.cell !== null && distance(q.cell, to) <= 2);
        if (threats.length) {
            const screened = threats.filter(q => v.players.some(s => s.id !== unit.id && s.side === v.side && s.status === 'standing' && s.cell !== null && distance(s.cell, q.cell) === 1)).length;
            protection += Math.min(6, 2 * screened) - Math.min(8, 4 * zones(v, enemy, to) + 2 * (threats.length - screened));
        }
    }
    else if (ownCarrier && held?.cell != null && !carrier) {
        protection = supportPosition(v, held, to, unit.id) - (unit.status === 'standing' ? supportPosition(v, held, from, unit.id) : 0);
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
    if (v.ball.kind === 'loose' && !p.hasBall)
        protection += recoverySupport(v, unit.id, to) - (unit.status === 'standing' ? recoverySupport(v, unit.id, from) : 0);
    const assist = !p.hasBall && (v.ball.kind === 'held' || v.match?.tactic && v.ball.kind === 'loose') ? assistGain(v, unit.id, to) * (ownCarrier && !held?.activated ? 0.5 : 1) : 0;
    const standing = unit.status === 'prone' && p.steps.some(s => s.kind === 'stand') ? w.standing : 0;
    // Prefer reliable pickups when comparing recovery paths; retain the full scoring reward.
    let pickupRisk = 0;
    if (recovery && !touchdown && v.match?.tactic && !v.bonus && ball.kind === 'loose') {
        const profile = unit.player.profile;
        let req = 2;
        while (req < 6 && !agilitySuccess(profile.ag, req, 1 - zones(v, enemy, ball.cell) - (v.weather === 'rain' ? 1 : 0)))
            req++;
        const chance = (7 - req) / 6;
        const failure = profile.skills.includes(SKILLS.SureHands) ? (1 - chance) ** 2 : 1 - chance;
        pickupRisk = 24 * failure;
    }
    const risk = (1 - p.success) * w.turnover * (p.hasBall ? urgency.risk : turnoverCoefficient(v.match?.tactic)) * contextualTurnoverCost(v, unit.id) + pickupRisk, movement = Math.max(0, p.spent - (v.activation ? unit.spent : 0)) * w.movement;
    protection *= tacticalCoefficient(v.match?.tactic, 'protection');
    // Reward actual reliable forward progress, not a hypothetical second activation.
    const breach = carrier && p.hasBall && v.match?.tactic && !v.bonus && !touchdown
        ? Math.min(4, Math.max(0, advance(from, v.attackX) - advance(to, v.attackX))) * 2 * p.success : 0;
    // Count only progress made after collecting the loose ball.
    const counterattack = recovery && ball.kind === 'loose' && v.match?.tactic && !v.bonus && !touchdown
        ? Math.min(4, Math.max(0, advance(ball.cell, v.attackX) - advance(to, v.attackX))) * 2
            * tacticalCoefficient(v.match.tactic, 'tempo') : 0;
    const lane = (ownCarrier || p.hasBall ? offensiveLaneGain(v, from, to) : 0) + (carrier && p.hasBall && coords(to)[0] !== v.attackX ? forwardLane(v, unit.id, to) - forwardLane(v, unit.id, from) : 0) + breach + counterattack;
    // Discourage unnecessary carrier exposure when a path leaves a tackle zone
    // without meaningful forward progress. Scoring routes remain exempt.
    const forward = advance(from, v.attackX) - advance(to, v.attackX);
    const exposed = carrier && p.hasBall && v.match?.tactic && !v.bonus && !touchdown && p.success < 1 && zones(v, enemy, from) > 0;
    const exposureCost = exposed ? 12 * (1 - p.success) * Math.max(0, 1 - Math.max(0, forward) / 3) : 0;
    const total = p.success * (touchdown + recovery + progress + protection + receiving + pressure + coverage + assist + approach + standing + lane) - risk - movement - exposureCost;
    return { touchdown, recovery, progress, protection, receiving, pressure, coverage, assist, approach, standing, risk: risk + exposureCost, movement, lane, total };
}
export function rankPaths(v, paths) {
    return paths.map(path => ({ path, evaluation: evaluatePath(v, path) })).sort((a, b) => b.evaluation.total - a.evaluation.total || b.path.success - a.path.success || a.path.spent - b.path.spent || a.path.player - b.path.player || a.path.destination - b.path.destination);
}
