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
// Conditional-success paths. No rerolls assumed: deliberately conservative probability.
// Other players remain fixed; paths stop on a scoring square. Search never consumes match RNG.
export function findPaths(v, id, budget) {
    const p = v.players.find(q => q.id === id);
    const before = budget.used;
    if (!p || !eligible(v, p) || v.activation?.action === 'block')
        return { paths: [], expanded: 0, exhausted: false };
    const profile = p.player.profile, sprint = profile.skills.includes(SKILLS.Sprint), limit = profile.ma + (sprint ? 3 : 2);
    const origin = p.cell, standing = p.status === 'standing', initialSpent = v.activation ? p.spent : 0;
    if (!standing && (profile.ma < 3 || initialSpent !== 0))
        return { paths: [], expanded: 0, exhausted: false };
    const start = { at: origin, spent: initialSpent + (standing ? 0 : 3), steps: standing ? [] : [{ kind: 'stand' }], success: 1, ball: v.ball.kind === 'held' && v.ball.player === id, leapUsed: v.activation ? p.leapUsed : false };
    const keyOf = (n) => [n.at, n.spent, n.ball, n.leapUsed].join(':');
    const queue = [start], best = new Map([[keyOf(start), start.success]]), paths = new Map();
    let exhausted = false;
    while (queue.length) {
        if (!budget.take()) {
            exhausted = true;
            break;
        }
        queue.sort((a, b) => a.spent - b.spent || b.success - a.success || a.at - b.at || Number(a.leapUsed) - Number(b.leapUsed));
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
        const add = (to, cost, prob, leap) => {
            if (occupancy(v, to, id) || n.spent + cost > limit)
                return;
            let ball = n.ball;
            if (!v.bonus && !ball && v.ball.kind === 'loose' && v.ball.cell === to) {
                let req = 2;
                while (req < 6 && !agilitySuccess(profile.ag, req, 1 - zones(v, other(p.side), to) - (v.weather === 'rain' ? 1 : 0)))
                    req++;
                prob *= probability(req);
                ball = true;
            }
            const next = { at: to, spent: n.spent + cost, steps: [...n.steps, { kind: leap ? 'leap' : 'step', to }], success: n.success * prob, ball, leapUsed: n.leapUsed || leap };
            const key = keyOf(next);
            if ((best.get(key) ?? -1) >= next.success)
                return;
            best.set(key, next.success);
            queue.push(next);
        };
        for (const to of neighbors(n.at)) {
            const c = movementCheck(profile.ag, zones(v, other(p.side), n.at), zones(v, other(p.side), to), n.spent, profile.ma, sprint, v.weather);
            add(to, 1, (c.dodge === null ? 1 : probability(c.dodge)) * (c.gfi === null ? 1 : probability(c.gfi)), false);
        }
        if (!n.leapUsed && profile.skills.includes(SKILLS.Leap) && n.spent + 2 <= limit) {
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
