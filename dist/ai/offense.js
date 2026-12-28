import { coords, SKILLS } from '../index.js';
import { zones } from './paths.js';
import { historicalPassRange, passThreshold, interceptionCandidates, interceptionThreshold, HISTORICAL_PASS_CHART } from '../match/pass.js';
import { catchThreshold } from '../match/ball.js';
import { tacticalCoefficient, turnoverCoefficient } from './tactics.js';
export const OFFENSE_VERSION = 'offense-v10';
// Independent experimental switches for R07.6.
export const OFFENSE_EXPERIMENT = Object.freeze({ urgency: true, protection: true, carrierQuota: true, support: true });
export const skillChance = (chance, skill) => skill ? 1 - (1 - chance) ** 2 : chance;
// Clock increments on turn start. Remaining includes the current activation turn.
export function offensiveUrgency(v) {
    if (!v.match || v.bonus)
        return { remaining: 8, progress: 1, risk: 1 };
    const remaining = Math.max(1, (v.match.turnsPerHalf ?? 8) + 1 - v.match.turns[v.side]);
    const margin = v.match.score[v.side] - v.match.score[v.side === 0 ? 1 : 0];
    const late = remaining <= 2;
    const tempo = tacticalCoefficient(v.match.tactic, 'tempo'), risk = turnoverCoefficient(v.match.tactic);
    const baseline = { remaining, progress: tempo * (late ? (margin < 0 ? 2 : margin === 0 ? 1.7 : 1.2) : 1), risk: risk * (late ? (margin < 0 ? .65 : margin === 0 ? .8 : 1.1) : 1) };
    if (!v.match.tactic || v.ball.kind !== 'held')
        return baseline;
    const id = v.ball.player, carrier = v.players.find(p => p.id === id && p.side === v.side);
    if (!carrier || carrier.cell === null)
        return baseline;
    const goalDistance = Math.abs(coords(carrier.cell)[0] - v.attackX);
    const availableTurns = Math.max(1, remaining - Number(carrier.activated));
    const mobility = Math.max(1, carrier.player.profile.ma - (carrier.status === 'prone' ? 3 / availableTurns : 0));
    // Increase urgency when the required pace approaches normal movement capacity.
    const pressure = Math.max(0, Math.min(1, (goalDistance / (availableTurns * mobility) - (OFFENSE_EXPERIMENT.urgency ? .25 : .4)) / (OFFENSE_EXPERIMENT.urgency ? .75 : .6)));
    const need = margin > 0 ? .5 : 1;
    return { ...baseline, progress: baseline.progress * (1 + .6 * pressure * need), risk: baseline.risk * (1 - .2 * pressure * need) };
}
const distance = (a, b) => { const [x, y] = coords(a), [u, w] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - w)); };
const direction = (v) => v.attackX === 25 ? 1 : -1;
// Fade only the additional cage bonuses as the scoring deadline approaches.
const cageClock = (v) => v.match ? Math.max(0, Math.min(1, ((v.match.turnsPerHalf ?? 8) - v.match.turns[v.side]) / 4)) : 1;
// Marginal value of a support position, not a mandatory formation.
export function supportPosition(v, carrier, at, supportId) {
    if (carrier.cell === null)
        return 0;
    const [cx, cy] = coords(carrier.cell), [x, y] = coords(at), dx = (x - cx) * direction(v), dy = Math.abs(y - cy), dist = distance(at, carrier.cell);
    const enemy = v.side === 0 ? 1 : 0;
    const threats = v.players.filter(p => p.side === enemy && p.status === 'standing' && p.cell !== null && distance(p.cell, carrier.cell) <= 5);
    const close = dist === 1 ? (Math.abs(dx) === 1 && dy === 1 ? 10 : 6) : 0;
    const approach = Math.max(0, 5 - dist) * 2;
    const screen = dx === 2 && dy <= 1 && threats.length ? 9 : 0;
    // Discourage bunching in a marked square. Existing occupation is handled by path search.
    const baseline = (close + approach + screen) * tacticalCoefficient(v.match?.tactic, 'cohesion') - 3 * zones(v, enemy, at);
    if (!v.match?.tactic || v.bonus)
        return baseline;
    // Anticipate a short forward advance without assuming a future activation or dice outcome.
    const ahead = Math.min(2, Math.abs(cx - v.attackX), carrier.player.profile.ma);
    const obstructs = dx > 0 && dx <= ahead && dy === 0 ? 8 : 0;
    // Preserve at least one free immediate forward square for the carrier.
    const next = cx + direction(v);
    let alternatives = 0;
    if (dx === 1 && dy <= 1 && ahead > 0) {
        for (let lateral = -1; lateral <= 1; lateral++) {
            const yy = cy + lateral;
            if (yy < 0 || yy > 14 || (next === x && yy === y))
                continue;
            if (!v.players.some(p => p.id !== supportId && p.cell === yy * 26 + next))
                alternatives++;
        }
    }
    const closesLane = dx === 1 && dy <= 1 && ahead > 0 && alternatives === 0 ? 12 : 0;
    if (!threats.length)
        return baseline - (obstructs + closesLane) * tacticalCoefficient(v.match.tactic, 'cohesion');
    // Prefer an open, unmarked forward destination; this is a geometric hint, not a legal path.
    let targetX = cx + ahead * direction(v), targetY = cy;
    if (OFFENSE_EXPERIMENT.support && !carrier.activated && ahead > 0) {
        let best = -Infinity;
        for (let step = 1; step <= ahead; step++)
            for (let lateral = -1; lateral <= 1; lateral++) {
                const xx = cx + step * direction(v), yy = cy + lateral;
                if (yy < 0 || yy > 14)
                    continue;
                const cell = yy * 26 + xx;
                if (v.players.some(p => p.cell === cell))
                    continue;
                const score = 3 * step - 6 * zones(v, enemy, cell) - Math.abs(lateral);
                if (score > best) {
                    best = score;
                    targetX = xx;
                    targetY = yy;
                }
            }
        if (best === -Infinity) {
            targetX = cx;
            targetY = cy;
        }
    }
    const futureDx = dx - ahead;
    const futureCorner = OFFENSE_EXPERIMENT.support && !carrier.activated ? targetX !== cx && Math.abs(x - targetX) === 1 && Math.abs(y - targetY) === 1 ? 9 : 0 : ahead > 0 && Math.abs(futureDx) === 1 && dy === 1 ? 6 : 0;
    const forwardScreen = dx >= 2 && dx <= 4 && dy >= 1 && dy <= 2 ? 4 : 0;
    const crowded = v.players.filter(p => p.id !== supportId && p.id !== carrier.id && p.side === v.side && p.status === 'standing' && p.cell !== null && distance(p.cell, at) <= 1).length;
    // Complement existing cage corners rather than stacking several supports on one flank.
    const corners = v.players.filter(p => p.id !== supportId && p.id !== carrier.id && p.side === v.side && p.status === 'standing' && p.cell !== null).map(p => coords(p.cell)).filter(([a, b]) => Math.abs(a - cx) === 1 && Math.abs(b - cy) === 1);
    const corner = Math.abs(dx) === 1 && dy === 1;
    const occupiedCorner = corners.some(([a, b]) => a === x && b === y);
    const oppositeFlank = corners.some(([, b]) => (b - cy) * (y - cy) < 0);
    const cageGain = corner && !occupiedCorner ? Math.min(3, corners.length) * 2 + (oppositeFlank ? 3 : 0) : 0;
    return baseline + (futureCorner + forwardScreen + cageGain * cageClock(v) - obstructs - closesLane - Math.max(0, crowded - 2) * 2) * tacticalCoefficient(v.match.tactic, 'cohesion');
}
// Geometric threat upper bound, not a prediction of a successful blitz.
export function carrierThreat(v, at) {
    return v.players.some(p => p.side !== v.side && p.cell !== null && (p.status === 'standing' || p.status === 'prone') && distance(p.cell, at) <= p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2) - (p.status === 'prone' ? 3 : 0));
}
export function carrierSafety(v, unit, at) {
    const enemy = v.side === 0 ? 1 : 0, [x, y] = coords(at);
    const friends = v.players.filter(p => p.id !== unit.id && p.side === v.side && p.status === 'standing' && p.cell !== null);
    const corners = friends.filter(p => { const [a, b] = coords(p.cell); return Math.abs(a - x) === 1 && Math.abs(b - y) === 1; }).length;
    const screen = friends.filter(p => { const [a, b] = coords(p.cell); return (a - x) * direction(v) === 2 && Math.abs(b - y) <= 1; }).length;
    const baseline = corners * 3 + screen * 2 + friends.filter(p => distance(p.cell, at) === 1).length - 5 * zones(v, enemy, at);
    if (!v.match?.tactic || v.bonus)
        return baseline;
    const threatened = v.players.some(p => p.side === enemy && p.status === 'standing' && p.cell !== null && distance(p.cell, at) <= 4);
    if (!threatened)
        return baseline;
    const diagonal = friends.filter(p => { const [a, b] = coords(p.cell); return Math.abs(a - x) === 1 && Math.abs(b - y) === 1; });
    const balanced = diagonal.some(p => coords(p.cell)[1] < y) && diagonal.some(p => coords(p.cell)[1] > y);
    const front = diagonal.some(p => (coords(p.cell)[0] - x) * direction(v) > 0);
    const rear = diagonal.some(p => (coords(p.cell)[0] - x) * direction(v) < 0);
    return baseline + (Number(balanced) * 3 + Number(front && rear) * 2) * cageClock(v) * tacticalCoefficient(v.match.tactic, 'cohesion');
}
// Forward, reachable reception lanes. No future dice or hypothetical transfer execution.
export function receivingPosition(v, unit, carrier, at) {
    if (v.bonus || carrier.cell === null || carrier.cell === at || carrier.status !== 'standing' || unit.activated)
        return 0;
    const hasPass = !v.used.includes('pass'), hasHandoff = !v.used.includes('handoff');
    if (!hasPass && !hasHandoff)
        return 0;
    const [x] = coords(at), [cx] = coords(carrier.cell), advance = (x - cx) * direction(v);
    if (advance <= 0)
        return 0;
    const enemy = v.side === 0 ? 1 : 0, mark = zones(v, enemy, at);
    const raw = (7 - catchThreshold(unit.player.profile.ag, mark, v.weather, true)) / 6;
    const skill = unit.player.profile.skills.includes(SKILLS.Catch), chance = skill ? 1 - (1 - raw) ** 2 : raw;
    const range = historicalPassRange(carrier.cell, at);
    const allowed = hasPass && range !== null && !(v.weather === 'blizzard' && (range === 'long' || range === 'bomb'));
    const passChance = allowed ? skillChance((7 - passThreshold(carrier.player.profile.ag, range, zones(v, enemy, carrier.cell), v.weather)) / 6, carrier.player.profile.skills.includes(SKILLS.Pass)) : 0;
    const delivery = Math.max(hasHandoff && distance(carrier.cell, at) === 1 ? 1 : 0, passChance);
    const base = chance * delivery * Math.min(advance, 7) * (skill ? 3 : 1.5) * tacticalCoefficient(v.match?.tactic, 'passing') - mark * 3;
    const tactic = v.match?.tactic;
    if (!tactic?.strategyId.startsWith('off_'))
        return base;
    if (carrier.activated)
        return 0;
    const intercept = allowed ? interceptionCandidates(carrier.cell, at, v.side, v.players.map(p => ({ id: p.id, side: p.side, cell: p.id === unit.id ? at : p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth) : [];
    const interception = Math.max(0, ...intercept.map(id => {
        const p = v.players.find(q => q.id === id);
        // The prospective receiver has moved; evaluate its new tackle zone.
        const projected = { ...v, players: v.players.map(q => q.id === unit.id ? { ...q, cell: at, status: 'standing' } : q) };
        return skillChance((7 - interceptionThreshold(p.player.profile.ag, zones(projected, v.side, p.cell), v.weather)) / 6, p.player.profile.skills.includes(SKILLS.Catch));
    }));
    const safePass = passChance * (1 - interception);
    const safeDelivery = Math.max(hasHandoff && distance(carrier.cell, at) === 1 ? 1 : 0, safePass);
    const goalDistance = Math.abs(x - v.attackX);
    // A moved receiver cannot move again this turn: reward future field position, not a second activation.
    const fieldPosition = 6 * Math.max(0, 1 - goalDistance / 12);
    const open = mark === 0 ? 4 : 0;
    const preference = tacticalCoefficient(tactic, 'passing');
    // A receiver who moves first may still catch a pass, but cannot activate again.
    // Reward a clear reception lane and an immediate catch in the end zone.
    const separation = mark === 0 ? Math.min(6, Math.max(0, advance)) * chance * safeDelivery : 0;
    const scoringReception = goalDistance === 0 ? 24 * chance * safeDelivery : 0;
    return chance * safeDelivery * (Math.min(advance, 7) * 1.5 + fieldPosition + open) * preference - mark * 3 + separation * preference + scoringReception;
}
/** Marginal lateral preference in the team's attacking orientation. */
export function offensiveLaneGain(v, from, to) {
    const tactic = v.match?.tactic;
    if (!tactic || !tactic.strategyId.startsWith('off_'))
        return 0;
    const lateral = (at) => (coords(at)[1] - 7) * direction(v);
    const width = (tactic.parameters.width - 50) / 50;
    const value = (at) => width * Math.abs(lateral(at)) + (tactic.preferredFlank === 'left' ? -lateral(at) : tactic.preferredFlank === 'right' ? lateral(at) : 0);
    return 2 * (value(to) - value(from));
}
