import { coords } from '../../index.js';
import { eligible } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { terminalValid } from './macro-executor.js';
import { classifyDefensiveDestinations } from './defensive-destinations.js';
import { createCollectivePlan } from './collective-plan.js';
const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
export function generateCollectiveDefense(view, entries, combat, limit = 64, pairLimit = 4096, ledger) {
    for (const n of [limit, pairLimit])
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid defensive limit');
    const out = [];
    let examined = 0, truncated = false;
    const finish = () => {
        const unique = new Map();
        for (const o of out)
            if (!unique.has(o.plan.plan.id))
                unique.set(o.plan.plan.id, o);
        const ranked = [...unique.values()].sort((a, b) => b.gain - a.gain || a.plan.plan.id.localeCompare(b.plan.plan.id));
        const selected = [];
        for (const kind of ['pressure-cover', 'recover-cover', 'dislodge-recover']) {
            const o = ranked.find(x => x.kind === kind);
            if (o && selected.length < limit)
                selected.push(o);
        }
        for (const o of ranked)
            if (selected.length < limit && !selected.includes(o))
                selected.push(o);
        return Object.freeze({ candidates: Object.freeze(selected), omitted: ranked.length - selected.length, examined, truncated });
    };
    if (macroContext(view) !== 'normal' || !view.match)
        return finish();
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    if (holder?.side === view.side)
        return finish();
    const anchor = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    if (anchor === null)
        return finish();
    const valid = entries.filter(e => validMacroPath(view, e.candidate.path) && e.candidate.player === e.candidate.path.player && e.candidate.at === e.candidate.path.destination);
    const add = (kind, first, tasks, gain) => {
        const id = JSON.stringify([kind, tasks.map(t => [t.actor, t.destination, t.actionKind, t.target])]);
        if (ledger && !ledger.take('candidates'))
            return;
        const plan = createCollectivePlan({ id, side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: kind === 'pressure-cover' ? 'prevent-score' : 'recover', primary: tasks[0].actor, tasks });
        out.push(Object.freeze({ plan, kind, first, conditional: true, gain }));
    };
    const spend = () => { if (examined >= pairLimit || ledger && !ledger.take('checks')) {
        truncated = true;
        return false;
    } examined++; return true; };
    const noLoss = (d) => !d.lostLanes.length && !d.lostReceivers.length && !d.lostPasses.length && d.carrierPressureGain >= 0;
    const coverGain = (d) => d.coveredLanes.length + d.markedReceivers.length + d.coveredPasses.length;
    const condition = holder ? { kind: 'ball-held', player: holder.id } : { kind: 'ball-loose' };
    for (const a of valid) {
        const c = a.candidate, d = a.defense;
        const pickup = ball.kind === 'loose' && c.path.hasBall;
        if (!pickup && (!holder || !d || d.carrierPressureGain <= 0 || !noLoss(d)))
            continue;
        const projected = { ...view, ball: pickup ? { kind: 'held', player: c.player } : view.ball, players: view.players.map(p => p.id === c.player ? { ...p, cell: c.at, status: 'standing', activated: true } : p) };
        for (const b of valid) {
            if (!spend())
                return finish();
            const q = b.candidate;
            if (q.player === c.player || q.at === c.at || q.path.hasBall || !validMacroPath(projected, q.path))
                continue;
            let gain = 0;
            if (pickup) {
                // Local escort after recovery, not a guarantee of safe possession.
                const actor = view.players.find(p => p.id === q.player);
                if (actor?.cell == null || distance(q.at, c.at) > 1 || distance(actor.cell, c.at) <= 1)
                    continue;
                gain = 1;
            }
            else {
                const next = classifyDefensiveDestinations(projected, { side: view.side, candidates: [q], truncated: false, unknownCells: 0 })[0];
                if (!next || !noLoss(next) || coverGain(next) <= 0 || distance(q.at, anchor) <= 2)
                    continue;
                gain = coverGain(next);
            }
            add(pickup ? 'recover-cover' : 'pressure-cover', a, [{ id: 'first', actor: c.player, role: pickup ? 'recovery' : 'pressure', dependsOn: [], conditions: [condition], destination: c.at, resource: null, actionKind: 'move' }, { id: 'cover', actor: q.player, role: pickup ? 'protector' : 'coverage', dependsOn: ['first'], conditions: [pickup ? { kind: 'ball-held', player: c.player } : condition, { kind: 'cell-free', cell: q.at }], destination: q.at, resource: null, actionKind: 'move' }], gain);
        }
    }
    if (holder)
        for (const a of combat) {
            if (a.target !== holder.id || a.player !== a.path.player || !validMacroPath(view, a.path, true) || !terminalValid(view, a, true) || a.kind === 'blitz' && view.used.includes('blitz'))
                continue;
            for (const p of view.players) {
                if (!spend())
                    return finish();
                if (p.id === a.player || p.cell === null || !eligible(view, p) || distance(p.cell, anchor) > p.player.profile.ma + 2)
                    continue;
                add('dislodge-recover', a, [{ id: 'dislodge', actor: a.player, role: 'pressure', dependsOn: [], conditions: [condition], destination: a.path.destination, resource: a.resource, actionKind: a.kind, target: holder.id }, { id: 'recover', actor: p.id, role: 'recovery', dependsOn: ['dislodge'], conditions: [{ kind: 'ball-loose' }], destination: null, resource: null, actionKind: 'move' }], 0);
            }
        }
    return finish();
}
