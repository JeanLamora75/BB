import { coords, neighbors } from '../index.js';
import { blockPlan, blockOutcome } from '../match/block.js';
import { eligible, occupancy } from './paths.js';
import { tacticalCoefficient, turnoverCoefficient } from './tactics.js';
const FACE = [0, 1, 2, 2, 3, 4];
export const blockPlayers = (v) => v.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, standing: p.status === 'standing', tackle: p.status === 'standing', strength: p.player.profile.st, skills: p.player.profile.skills }));
// Reward removal of a standing obstacle, not an unverified push destination.
export function carrierLaneValue(v, target) {
    if (!v.match?.tactic || v.bonus || v.ball.kind !== 'held')
        return 0;
    const id = v.ball.player, carrier = v.players.find(p => p.id === id && p.side === v.side);
    const opponent = v.players.find(p => p.id === target && p.side !== v.side);
    if (!carrier || carrier.cell === null || !opponent || opponent.cell === null || opponent.status !== 'standing')
        return 0;
    const [cx, cy] = coords(carrier.cell), [x, y] = coords(opponent.cell);
    const dx = (x - cx) * (v.attackX === 25 ? 1 : -1), dy = Math.abs(y - cy);
    const immediate = Math.abs(dx) <= 1 && dy <= 1 ? 12 : 0;
    const forward = dx >= 1 && dx <= Math.min(4, carrier.player.profile.ma) && dy <= 1 ? 10 : 0;
    // Count free forward squares whose tackle pressure this knockdown removes.
    const next = cx + (v.attackX === 25 ? 1 : -1);
    let opened = 0;
    if (next >= 0 && next <= 25) {
        const marked = neighbors(opponent.cell);
        for (let lateral = -1; lateral <= 1; lateral++) {
            const yy = cy + lateral;
            if (yy < 0 || yy > 14)
                continue;
            const at = yy * 26 + next;
            if (!occupancy(v, at, carrier.id) && marked.includes(at))
                opened += lateral === 0 ? 4 : 2;
        }
    }
    return (immediate + forward + opened) * tacticalCoefficient(v.match.tactic, 'cohesion');
}
export function faceValue(v, a, b, f) {
    const p = v.players.find(q => q.id === a), q = v.players.find(q => q.id === b);
    const o = blockOutcome(f, p.player.profile.skills, q.player.profile.skills);
    const tactic = v.match?.tactic;
    const targetCarrier = v.ball.kind === 'held' && v.ball.player === b;
    const aggression = tacticalCoefficient(tactic, 'aggression');
    // Prioritize stopping a carrier who is close to our end zone.
    const defensiveCarrier = targetCarrier && !v.bonus && tactic?.strategyId.startsWith('def_') && q.side !== v.side && q.cell !== null;
    const goalDistance = q.cell === null ? 25 : Math.abs(coords(q.cell)[0] - (25 - v.attackX));
    const urgency = defensiveCarrier ? Math.max(0, 12 - goalDistance) * 2 : 0;
    // Approximate recovery readiness around the current carrier, not the actual bounce.
    const recoveryReady = defensiveCarrier ? v.players.filter(unit => {
        if (unit.id === a || unit.side !== v.side || unit.status !== 'standing' || unit.cell === null || unit.activated)
            return false;
        const [x, y] = coords(unit.cell), [cx, cy] = coords(q.cell);
        if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) > 2)
            return false;
        return !v.players.some(enemy => enemy.id !== b && enemy.side !== v.side && enemy.status === 'standing' && enemy.cell !== null && neighbors(enemy.cell).includes(unit.cell));
    }).length : 0;
    const carrierReward = targetCarrier ? 65 + urgency + Math.min(2, recoveryReady) * 6 * tacticalCoefficient(tactic, 'cohesion') : 0;
    const remaining = tactic && !v.bonus ? v.players.filter(unit => unit.id !== a && eligible(v, unit)).length : 0;
    const activationRisk = Math.min(10, remaining) * 3;
    return (o.defenderDown ? 18 * aggression + carrierReward + carrierLaneValue(v, b) : 0) + (o.push ? 3 * aggression : 0) - (o.attackerDown ? (90 + activationRisk + (v.ball.kind === 'held' && v.ball.player === a ? 65 : 0)) * turnoverCoefficient(tactic) : 0);
}
export function expectedBlock(v, a, b) {
    const plan = blockPlan(blockPlayers(v), a, b), values = FACE.map(f => faceValue(v, a, b, f));
    let total = 0, count = 0;
    const visit = (left, current) => { if (!left) {
        total += current;
        count++;
        return;
    } for (const value of values)
        visit(left - 1, plan.chooser === v.side ? Math.max(current, value) : Math.min(current, value)); };
    visit(plan.dice, plan.chooser === v.side ? -Infinity : Infinity);
    return total / count;
}
// Evaluate a support move by the best improvement to an available teammate's legal block.
// Do not reward already-used blockers or count several hypothetical blocks as certain.
export function assistGain(v, id, to) {
    const unit = v.players.find(p => p.id === id);
    if (!unit || unit.cell === null || !eligible(v, unit) || v.ball.kind === 'held' && v.ball.player === id)
        return 0;
    const from = unit.cell;
    const enemies = v.players.filter(p => p.side !== v.side && p.status === 'standing' && p.cell !== null && (neighbors(to).includes(p.cell) || neighbors(from).includes(p.cell)));
    if (!enemies.length)
        return 0;
    const projected = { ...v, players: v.players.map(p => p.id === id ? { ...p, cell: to, status: 'standing' } : p) };
    let best = 0;
    for (const target of enemies)
        for (const actor of v.players) {
            if (actor.id === id || actor.status !== 'standing' || actor.cell === null || !eligible(v, actor) || !neighbors(actor.cell).includes(target.cell))
                continue;
            const before = expectedBlock(v, actor.id, target.id), after = expectedBlock(projected, actor.id, target.id);
            if (after > 0)
                best = Math.max(best, after - Math.max(0, before) + Math.min(12, Math.max(0, -before) * .25));
        }
    // Consider a bounded one-step blitz approach to the opposing carrier.
    if (v.match?.tactic?.strategyId.startsWith('def_') && !v.bonus && !v.used.includes('blitz') && v.ball.kind === 'held') {
        const carrierId = v.ball.player;
        const target = enemies.find(p => p.id === carrierId);
        if (target && target.cell !== null) {
            for (const actor of v.players) {
                if (actor.id === id || actor.side !== v.side || actor.status !== 'standing' || actor.cell === null || !eligible(v, actor) || actor.player.profile.ma < 2 || neighbors(actor.cell).includes(target.cell))
                    continue;
                for (const at of neighbors(actor.cell)) {
                    if (!neighbors(target.cell).includes(at) || occupancy(v, at, actor.id) || occupancy(projected, at, actor.id))
                        continue;
                    // Only consider approaches that do not require a dodge.
                    if (v.players.some(p => p.side !== v.side && p.status === 'standing' && p.cell !== null && neighbors(p.cell).includes(actor.cell)))
                        continue;
                    const move = (view) => ({ ...view, players: view.players.map(p => p.id === actor.id ? { ...p, cell: at } : p) });
                    const before = expectedBlock(move(v), actor.id, target.id), after = expectedBlock(move(projected), actor.id, target.id);
                    if (after > 0)
                        best = Math.max(best, .75 * (after - Math.max(0, before)));
                }
            }
        }
    }
    return Math.min(35, best * .85);
}
