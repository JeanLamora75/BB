import { coords, neighbors } from '../../index.js';
import { historicalPassRange } from '../../match/pass.js';
import { eligible } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { assessSupport } from './coordination.js';
import { createCollectivePlan } from './collective-plan.js';
export function generateCollectiveOffense(view, entries, limit = 64, ledger) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid offensive limit');
    const out = [];
    if (macroContext(view) !== 'normal' || !view.match || view.ball.kind !== 'held')
        return { candidates: out, omitted: 0 };
    const holder = view.ball.player, p = view.players.find(q => q.id === holder);
    if (!p || p.cell === null || p.status !== 'standing' || !eligible(view, p))
        return { candidates: out, omitted: 0 };
    const origin = p.cell;
    const add = (kind, first, tasks, gain) => {
        const id = JSON.stringify([kind, tasks.map(t => [t.actor, t.destination, t.actionKind, t.target])]);
        if (ledger && !ledger.take('candidates'))
            return;
        const plan = createCollectivePlan({ id, side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: kind === 'mobile-protection' ? 'protect' : 'transfer', primary: holder, tasks });
        out.push(Object.freeze({ plan, first, kind, geometricGain: gain, conditional: true }));
    };
    const off = entries.filter(e => e.candidate.player !== holder && !e.candidate.path.hasBall && validMacroPath(view, e.candidate.path));
    for (const first of entries) {
        if (ledger && !ledger.take('checks'))
            break;
        const c = first.candidate;
        if (c.player !== holder || !c.path.hasBall || !validMacroPath(view, c.path) || coords(c.at)[0] === view.attackX || !(c.progress > 0 || first.carrier?.roles.includes('escape') || first.carrier?.roles.includes('flank')))
            continue;
        const base = assessSupport(view, holder, c.at);
        for (const e of off) {
            if (ledger && !ledger.take('checks'))
                break;
            const q = e.candidate;
            if (!neighbors(c.at).includes(q.at) || q.at === c.at)
                continue;
            const projected = { ...view, players: view.players.map(u => u.id === q.player ? { ...u, cell: q.at, status: 'standing' } : u) };
            const gain = base.exposedApproaches - assessSupport(projected, holder, c.at).exposedApproaches;
            if (gain <= 0)
                continue;
            add('mobile-protection', first, [{ id: 'advance', actor: holder, role: 'carrier', dependsOn: [], conditions: [{ kind: 'ball-held', player: holder }], destination: c.at, resource: null, actionKind: 'move' }, { id: 'protect', actor: q.player, role: 'protector', dependsOn: ['advance'], conditions: [{ kind: 'ball-held', player: holder }, { kind: 'actor-at', player: holder, cell: c.at }, { kind: 'cell-free', cell: q.at }], destination: q.at, resource: null, actionKind: 'move' }], gain);
        }
    }
    for (const first of off) {
        if (ledger && !ledger.take('checks'))
            break;
        const c = first.candidate, r = first.receiver;
        if (!r || r.depthAhead <= 0 || r.receiverZones !== 0)
            continue;
        const range = historicalPassRange(origin, c.at);
        for (const kind of ['pass', 'handoff']) {
            if (ledger && !ledger.take('checks'))
                break;
            if (view.used.includes(kind) || (kind === 'handoff' ? !neighbors(origin).includes(c.at) : range === null || view.weather === 'blizzard' && (range === 'long' || range === 'bomb')))
                continue;
            add('receiver-transfer', first, [{ id: 'receive-position', actor: c.player, role: 'receiver', dependsOn: [], conditions: [{ kind: 'ball-held', player: holder }], destination: c.at, resource: null, actionKind: 'move' }, { id: 'transfer', actor: holder, role: 'carrier', dependsOn: ['receive-position'], conditions: [{ kind: 'ball-held', player: holder }, { kind: 'actor-at', player: c.player, cell: c.at }, { kind: 'resource-available', resource: kind }], destination: origin, resource: kind, actionKind: kind, target: c.player }], r.depthAhead);
        }
    }
    const unique = new Map();
    for (const o of out) {
        const prior = unique.get(o.plan.plan.id);
        if (!prior || prior.first.candidate.path.success < o.first.candidate.path.success)
            unique.set(o.plan.plan.id, o);
    }
    const ranked = [...unique.values()].sort((a, b) => b.first.candidate.path.success - a.first.candidate.path.success || b.geometricGain - a.geometricGain || a.plan.plan.id.localeCompare(b.plan.plan.id));
    const selected = [];
    for (const kind of ['mobile-protection', 'receiver-transfer']) {
        const o = ranked.find(x => x.kind === kind);
        if (o && selected.length < limit)
            selected.push(o);
    }
    for (const o of ranked)
        if (selected.length < limit && !selected.includes(o))
            selected.push(o);
    return Object.freeze({ candidates: Object.freeze(selected), omitted: ranked.length - selected.length });
}
