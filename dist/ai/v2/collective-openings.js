import { coords, neighbors } from '../../index.js';
import { eligible } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { createCollectivePlan } from './collective-plan.js';
export function generateCollectiveOpenings(view, entries, limit = 64, ledger) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid opening limit');
    const out = [];
    if (macroContext(view) !== 'normal' || !view.match || view.ball.kind !== 'held')
        return { candidates: out, omitted: 0 };
    const holder = view.ball.player, carrier = view.players.find(p => p.id === holder);
    if (!carrier || carrier.cell === null || !eligible(view, carrier))
        return { candidates: out, omitted: 0 };
    const anchor = carrier.cell, forward = (at) => neighbors(anchor).includes(at) && Math.abs(coords(at)[0] - view.attackX) < Math.abs(coords(anchor)[0] - view.attackX);
    const add = (entry, laneCell, attacker, target, gain, blitz = false) => {
        const c = entry.candidate;
        const tasks = [{ id: 'prepare', actor: c.player, role: attacker === null ? 'opener' : 'block-support', dependsOn: [], conditions: [{ kind: 'ball-held', player: holder }], destination: c.at, resource: null, actionKind: 'move' }];
        if (attacker !== null)
            tasks.push({ id: 'open', actor: attacker, role: 'opener', dependsOn: ['prepare'], conditions: [{ kind: 'ball-held', player: holder }, { kind: 'actor-at', player: target, cell: laneCell }], destination: null, resource: blitz ? 'blitz' : null, actionKind: blitz ? 'blitz' : 'block', target: target });
        tasks.push({ id: 'advance', actor: holder, role: 'carrier', dependsOn: [attacker === null ? 'prepare' : 'open'], conditions: [{ kind: 'ball-held', player: holder }, { kind: 'cell-free', cell: laneCell }], destination: laneCell, resource: null, actionKind: 'move' });
        if (ledger && !ledger.take('candidates'))
            return;
        const plan = createCollectivePlan({ id: ['opening', c.player, c.at, attacker, target, laneCell, blitz].join(':'), side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: 'open-lane', primary: holder, tasks });
        out.push(Object.freeze({ plan, preparation: entry, obstacle: target, laneCell, diceGain: gain, conditional: true }));
    };
    for (const entry of entries) {
        if (ledger && !ledger.take('checks'))
            break;
        const c = entry.candidate, s = entry.support;
        if (!s || c.player === holder || c.path.hasBall || !validMacroPath(view, c.path))
            continue;
        if (s.clearedForwardCell !== null && forward(s.clearedForwardCell))
            add(entry, s.clearedForwardCell, null, null, 0);
        for (const b of s.blockChanges) {
            if (ledger && !ledger.take('checks'))
                break;
            if (b.after <= b.before || b.attacker === holder || b.attacker === c.player)
                continue;
            const a = view.players.find(p => p.id === b.attacker), t = view.players.find(p => p.id === b.target);
            if (!a || !t || !eligible(view, a) || a.status !== 'standing' || a.cell === null || t.side === view.side || t.status !== 'standing' || t.cell === null || !forward(t.cell) || !neighbors(a.cell).includes(t.cell))
                continue;
            add(entry, t.cell, a.id, t.id, b.after - b.before);
            if (!view.used.includes('blitz'))
                add(entry, t.cell, a.id, t.id, b.after - b.before, true);
        }
    }
    const unique = new Map();
    for (const o of out) {
        const prior = unique.get(o.plan.plan.id);
        if (!prior || prior.preparation.candidate.path.success < o.preparation.candidate.path.success)
            unique.set(o.plan.plan.id, o);
    }
    const ranked = [...unique.values()].sort((a, b) => b.preparation.candidate.path.success - a.preparation.candidate.path.success || b.diceGain - a.diceGain || a.plan.plan.id.localeCompare(b.plan.plan.id));
    return Object.freeze({ candidates: Object.freeze(ranked.slice(0, limit)), omitted: Math.max(0, ranked.length - limit) });
}
