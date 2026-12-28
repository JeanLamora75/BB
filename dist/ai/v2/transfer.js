import { offensivePassPreference, offensiveLanePreference } from './offensive-tactics.js';
import { assessRedistribution } from './redistribution.js';
import { receiverReach, tacticalFit } from './player-fit.js';
import { coords, neighbors, SKILLS } from '../../index.js';
import { catchThreshold } from '../../match/ball.js';
import { historicalPassRange, passThreshold, interceptionCandidates, HISTORICAL_PASS_CHART } from '../../match/pass.js';
import { DecisionPathCache } from './path-cache.js';
import { eligible, zones, SearchBudget } from '../paths.js';
const chance = (n, retry) => { const p = Math.max(0, Math.min(1, (7 - n) / 6)); return retry ? 1 - (1 - p) ** 2 : p; };
export function chooseTransfer(v, budget, direct, preferredReceiver, allowRedistribution = false) {
    if (v.blocked || v.turnover || v.activation || v.bonus || v.ball.kind !== 'held')
        return null;
    const id = v.ball.player, a = v.players.find(p => p.id === id);
    if (!a || !eligible(v, a) || a.status !== 'standing' || a.cell === null)
        return null;
    const from = a.cell, enemy = v.side === 0 ? 1 : 0, dist = (c) => Math.abs(coords(c)[0] - v.attackX);
    let best = null, bestValue = -Infinity;
    for (const b of v.players.filter(p => p.id !== id && (preferredReceiver === undefined || p.id === preferredReceiver) && p.side === v.side && p.status === 'standing' && p.cell !== null).sort((a, b) => (allowRedistribution ? tacticalFit(b).mobility - tacticalFit(a).mobility : 0) || a.id - b.id)) {
        if (!budget.take())
            break;
        const to = b.cell, advance = dist(from) - dist(to);
        const alternative = advance < 1 || Boolean(direct && dist(to) >= dist(direct.destination));
        if (zones(v, enemy, to) > 0 || alternative && !allowRedistribution)
            continue;
        const receive = chance(catchThreshold(b.player.profile.ag, zones(v, enemy, to), v.weather, true), b.player.profile.skills.includes(SKILLS.Catch));
        const options = [];
        if (!v.used.includes('handoff') && neighbors(from).includes(to))
            options.push({ kind: 'handoff', intention: 'ADVANCE_BALL', player: id, target: b.id, success: receive, advance });
        const range = historicalPassRange(from, to);
        if (!v.used.includes('pass') && range !== null && !(v.weather === 'blizzard' && (range === 'long' || range === 'bomb')) && interceptionCandidates(from, to, v.side, v.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth).length === 0) {
            options.push({ kind: 'pass', intention: 'ADVANCE_BALL', player: id, target: b.id, success: receive * chance(passThreshold(a.player.profile.ag, range, zones(v, enemy, from), v.weather), a.player.profile.skills.includes(SKILLS.Pass)), advance });
        }
        if (alternative) {
            const reliable = options.filter(o => o.success >= 0.75 && (!direct || o.success >= direct.success));
            if (!reliable.length || budget.remaining < 4)
                continue;
            const opportunity = assessRedistribution(v, b.id, budget);
            if (!opportunity || opportunity.projectedGain <= Math.max(0, direct ? dist(from) - dist(direct.destination) : 0))
                continue;
            for (const o of reliable) {
                const mobileRole = opportunity.role === 'blitzer' || opportunity.role === 'runner' || opportunity.role === 'receiver';
                const value = (opportunity.projectedGain + 2 * opportunity.flankGain + (mobileRole && opportunity.flankGain > 0 ? 0.5 : 0)) * o.success + (o.kind === 'pass' ? offensivePassPreference(v) - 1 : 0) + offensiveLanePreference(v, to);
                if (value > bestValue) {
                    best = { ...o, projectedGain: opportunity.projectedGain, flankGain: opportunity.flankGain };
                    bestValue = value;
                }
            }
            continue;
        }
        for (const o of options) {
            const value = (o.advance + 0.5 * receiverReach(v, b)) * o.success * (o.kind === 'pass' ? offensivePassPreference(v) : 1) + offensiveLanePreference(v, to);
            if (o.success >= 0.75 && (!direct || o.success >= direct.success) && value > bestValue) {
                best = o;
                bestValue = value;
            }
        }
    }
    return best;
}
// Prepare a receiver only when the projected transfer passes the existing
// reliability policy and no immediate transfer was selected by the caller.
export function chooseReceiverPreparation(v, budget, direct, cache = new DecisionPathCache()) {
    if (v.blocked || v.turnover || v.activation || v.bonus || v.ball.kind !== 'held' || (v.used.includes('pass') && v.used.includes('handoff')))
        return null;
    const id = v.ball.player, carrier = v.players.find(p => p.id === id);
    if (!carrier || !eligible(v, carrier) || carrier.cell === null || carrier.status !== 'standing')
        return null;
    const dist = (c) => Math.abs(coords(c)[0] - v.attackX), baseline = dist(direct?.destination ?? carrier.cell);
    const units = v.players.filter(p => p.id !== id && eligible(v, p)).sort((a, b) => a.id - b.id);
    let best = null;
    for (let i = 0; i < units.length && budget.remaining >= 4; i++) {
        const p = units[i];
        const local = new SearchBudget(Math.max(1, Math.floor(budget.remaining / (units.length - i) / 3)));
        const paths = cache.search(v, p.id, local, true, 'local');
        for (let n = 0; n < local.used; n++)
            budget.take();
        for (const path of paths.paths) {
            if (budget.remaining < 2 || !budget.take())
                break;
            if (path.success !== 1 || path.hasBall || path.destination === p.cell || dist(path.destination) >= baseline)
                continue;
            const projected = { ...v, players: v.players.map(q => q.id === p.id ? { ...q, cell: path.destination, status: 'standing', activated: true } : q) };
            const transfer = chooseTransfer(projected, budget, direct);
            if (transfer?.target !== p.id)
                continue;
            if (!best || transfer.advance * transfer.success > best.transfer.advance * best.transfer.success)
                best = { path, transfer };
        }
    }
    return best;
}
