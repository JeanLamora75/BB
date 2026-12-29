import { coords, neighbors, SKILLS } from '../index.js';
import { movementCheck, agilitySuccess } from '../match/rules.js';
export const AI_CONFIG = Object.freeze({ A: Object.freeze({ depth: 1, width: 1, budget: 250 }), B: Object.freeze({ depth: 2, width: 4, budget: 1000 }), C: Object.freeze({ depth: 3, width: 8, budget: 3000 }) });
export class SearchBudget {
    limit;
    #used = 0;
    constructor(limit) { if (!Number.isSafeInteger(limit) || limit < 0)
        throw new Error('Budget invalide'); this.limit = limit; }
    get used() { return this.#used; }
    get remaining() { return this.limit - this.#used; }
    take() { if (!this.remaining)
        return false; this.#used++; return true; }
}
const other = (s) => s === 0 ? 1 : 0;
const probability = (threshold) => (7 - threshold) / 6;
export function occupancy(v, at, ignore = -1) { return v.players.find(p => p.id !== ignore && p.cell === at); }
export function zones(v, side, at) { return v.players.filter(p => p.side === side && p.status === 'standing' && p.cell !== null && neighbors(p.cell).includes(at)).length; }
export function eligible(v, p) { return !v.blocked && !v.turnover && p.side === v.side && p.cell !== null && (!v.bonus || v.bonusEligible.includes(p.id)) && (v.activation ? v.activation.id === p.id : !p.activated) && (p.status === 'standing' || p.status === 'prone'); }
export function activationCandidates(v) {
    if (v.activation)
        return [];
    const out = [];
    for (const p of v.players) {
        if (!eligible(v, p))
            continue;
        out.push({ player: p.id, action: 'move' });
        if (p.status === 'standing' && neighbors(p.cell).some(c => { const q = occupancy(v, c); return q?.side === other(p.side) && q.status === 'standing'; }))
            out.push({ player: p.id, action: 'block' });
        for (const action of ['blitz', 'pass', 'handoff', 'foul'])
            if (!v.used.includes(action) && (!v.bonus || action !== 'pass' && action !== 'handoff'))
                out.push({ player: p.id, action });
    }
    return out;
}
// Conditional-success paths. Skill rerolls are conservatively allocated to the first eligible check; no team rerolls assumed.
// Other players remain fixed; paths stop on a scoring square. Search never consumes match RNG.
export function findPaths(v, id, budget, conservative = false, orientation = 'objective', targets = []) {
    const p = v.players.find(q => q.id === id);
    const before = budget.used;
    if (!p || !eligible(v, p) || v.activation?.action === 'block')
        return { paths: [], expanded: 0, exhausted: false };
    const profile = p.player.profile, sprint = profile.skills.includes(SKILLS.Sprint), limit = profile.ma + (conservative ? 0 : sprint ? 3 : 2);
    const origin = p.cell, standing = p.status === 'standing', initialSpent = v.activation ? p.spent : 0;
    if (!standing && (profile.ma < 3 || initialSpent !== 0))
        return { paths: [], expanded: 0, exhausted: false };
    const start = { at: origin, spent: initialSpent + (standing ? 0 : 3), steps: standing ? [] : [{ kind: 'stand' }], success: 1, ball: v.ball.kind === 'held' && v.ball.player === id, leapUsed: v.activation ? p.leapUsed : false, dodgeCredit: profile.skills.includes(SKILLS.Dodge) && !(v.activation && p.dodgeUsed) };
    const keyOf = (n) => [n.at, n.spent, n.ball, n.leapUsed, n.dodgeCredit].join(':');
    const distance = (a, b) => { const [x, y] = coords(a), [u, w] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - w)); };
    const goalDistance = (at) => Math.abs(coords(at)[0] - v.attackX);
    const objective = (n) => {
        if (orientation === 'local')
            return 0;
        if (v.ball.kind === 'loose' && !v.bonus) {
            if (!n.ball)
                return distance(n.at, v.ball.cell);
            // Anchor the second phase at the pickup square: no discontinuity at recovery.
            return v.match?.tactic ? goalDistance(n.at) - goalDistance(v.ball.cell) : 0;
        }
        if (orientation === 'support' && !start.ball && targets.length)
            return Math.min(...targets.map(t => distance(n.at, t)));
        if (orientation === 'support' && !start.ball && v.ball.kind === 'held') {
            const holder = v.players.find(q => q.id === (v.ball.kind === 'held' ? v.ball.player : -1));
            if (holder?.cell != null) {
                const d = distance(n.at, holder.cell);
                return holder.side === p.side ? Math.max(0, d - 2) : Math.max(0, d - 1);
            }
        }
        return start.ball ? goalDistance(n.at) : 0;
    };
    // Give reliable carrier detours more opportunity within the existing search budget.
    const tacticalObjective = Boolean(v.match?.tactic && !v.bonus && orientation !== 'local');
    // Apply the same reliability weight throughout a recovery search, avoiding
    // a sudden penalty increase at the pickup transition.
    const ownPossession = v.ball.kind === 'held' && v.players.some(q => q.id === (v.ball.kind === 'held' ? v.ball.player : -1) && q.side === v.side);
    const carrierRiskWeight = tacticalObjective && (start.ball || v.ball.kind === 'loose') ? 8 : v.match?.tactic && !v.bonus && ownPossession && !start.ball ? 8 : 4;
    // Reward useful regulation movement after pickup, without rewarding extra
    // sprint steps or lateral movement. Keep the bonus bounded.
    const recoveryProgress = (n) => {
        if (!tacticalObjective || v.ball.kind !== 'loose' || !n.ball || n.spent > profile.ma)
            return 0;
        return Math.min(3, Math.max(0, goalDistance(v.ball.cell) - goalDistance(n.at))) * n.success;
    };
    const priority = (n) => n.spent + 2 * objective(n) + (1 - n.success) * carrierRiskWeight - recoveryProgress(n);
    const queue = [start], best = new Map([[keyOf(start), start.success]]), paths = new Map();
    let exhausted = false;
    while (queue.length) {
        if (!budget.take()) {
            exhausted = true;
            break;
        }
        queue.sort((a, b) => priority(a) - priority(b) || objective(a) - objective(b) || a.spent - b.spent || b.success - a.success || a.at - b.at || Number(a.leapUsed) - Number(b.leapUsed));
        const n = queue.shift(), key = keyOf(n);
        if ((best.get(key) ?? -1) > n.success)
            continue;
        if (n.steps.length) {
            const k = [n.at, n.ball, n.leapUsed].join(':'), prior = paths.get(k);
            if (!prior || n.success > prior.success || n.success === prior.success && n.spent < prior.spent)
                paths.set(k, { player: id, destination: n.at, steps: n.steps, spent: n.spent, success: n.success, hasBall: n.ball });
        }
        if (n.spent >= limit || n.ball && coords(n.at)[0] === v.attackX)
            continue;
        const add = (to, cost, prob, leap, dodgeCredit = n.dodgeCredit) => {
            if (occupancy(v, to, id) || n.spent + cost > limit)
                return;
            let ball = n.ball;
            if (!v.bonus && !ball && v.ball.kind === 'loose' && v.ball.cell === to) {
                let req = 2;
                while (req < 6 && !agilitySuccess(profile.ag, req, 1 - zones(v, other(p.side), to) - (v.weather === 'rain' ? 1 : 0)))
                    req++;
                const chance = probability(req);
                prob *= profile.skills.includes(SKILLS.SureHands) ? 1 - (1 - chance) ** 2 : chance;
                ball = true;
            }
            const next = { at: to, spent: n.spent + cost, steps: [...n.steps, { kind: leap ? 'leap' : 'step', to }], success: n.success * prob, ball, leapUsed: n.leapUsed || leap, dodgeCredit };
            const key = keyOf(next);
            if ((best.get(key) ?? -1) >= next.success)
                return;
            best.set(key, next.success);
            queue.push(next);
        };
        for (const to of neighbors(n.at)) {
            const c = movementCheck(profile.ag, zones(v, other(p.side), n.at), zones(v, other(p.side), to), n.spent, profile.ma, sprint, v.weather);
            const dodge = c.dodge === null ? 1 : probability(c.dodge);
            add(to, 1, (c.dodge !== null && n.dodgeCredit ? 1 - (1 - dodge) ** 2 : dodge) * (c.gfi === null ? 1 : probability(c.gfi)), false, n.dodgeCredit && c.dodge === null);
        }
        if (!conservative && !n.leapUsed && profile.skills.includes(SKILLS.Leap) && n.spent + 2 <= limit) {
            const targets = new Set(neighbors(n.at).flatMap(c => [c, ...neighbors(c)]));
            targets.delete(n.at);
            const extra = Math.max(0, n.spent + 2 - profile.ma) - Math.max(0, n.spent - profile.ma);
            const prob = probability(Math.max(2, Math.min(6, 7 - profile.ag))) * Math.pow(probability(v.weather === 'blizzard' ? 3 : 2), extra);
            for (const to of [...targets].sort((a, b) => a - b))
                add(to, 2, prob, true);
        }
    }
    return { paths: [...paths.values()].sort((a, b) => a.destination - b.destination || b.success - a.success || a.spent - b.spent), expanded: budget.used - before, exhausted };
}
