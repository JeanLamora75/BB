import { coords } from '../../index.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { assessSupport } from './coordination.js';
import { createCollectivePlan } from './collective-plan.js';
function moved(view, a) {
    return { ...view, players: view.players.map(p => p.id === a.player ? { ...p, cell: a.path.destination, status: 'standing', activated: true, spent: a.path.spent } : p) };
}
export function offensiveProtection(view, actions, limits = { checks: 4096, plans: 64 }, ledger) {
    for (const n of Object.values(limits))
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid protection budget');
    const intents = [];
    let checks = 0, truncated = false;
    const finish = () => Object.freeze({ intents: Object.freeze(intents), diagnostics: Object.freeze({ checks, truncated, coverage: 'supplied-actions-only' }) });
    if (macroContext(view) !== 'normal' || !view.match || view.ball.kind !== 'held')
        return finish();
    const holder = view.ball.player, p = view.players.find(q => q.id === holder && q.side === view.side && q.status === 'standing');
    if (!p || p.cell === null)
        return finish();
    const origin = p.cell;
    const moves = actions.filter((a) => a.kind === 'move' && a.player === a.path.player && validMacroPath(view, a.path));
    const supports = moves.filter(a => a.player !== holder && !a.path.hasBall);
    const advances = moves.filter(a => a.player === holder && a.path.hasBall && coords(a.path.destination)[0] !== view.attackX && a.path.destination !== origin);
    const take = () => { if (checks >= limits.checks || ledger && !ledger.take('checks')) {
        truncated = true;
        return false;
    } checks++; return true; };
    const seen = new Set();
    const add = (mode, sequence, at, before, after) => {
        const id = JSON.stringify(['offensive-protection', mode, sequence.map(a => [a.player, a.path.destination])]);
        if (seen.has(id))
            return;
        if (intents.length >= limits.plans) {
            truncated = true;
            return;
        }
        seen.add(id);
        const tasks = sequence.map((a, i) => ({ id: String(i), actor: a.player, role: a.player === holder ? 'carrier' : 'protector', dependsOn: i ? [String(i - 1)] : [], conditions: [{ kind: 'ball-held', player: holder }, ...(i ? [{ kind: 'actor-at', player: sequence[i - 1].player, cell: sequence[i - 1].path.destination }] : [])], destination: a.path.destination, resource: null, actionKind: 'move' }));
        if (ledger && !ledger.take('candidates')) {
            truncated = true;
            return;
        }
        const plan = createCollectivePlan({ id, side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: 'protect', primary: sequence.some(a => a.player === holder) ? holder : sequence[0].player, tasks });
        intents.push(Object.freeze({ mode, first: sequence[0], plan, destination: at, progress: Math.abs(view.attackX - coords(origin)[0]) - Math.abs(view.attackX - coords(at)[0]), exposureBefore: before, exposureAfter: after, conditional: true }));
    };
    // Round-robin modes are left to orchestration; each candidate is conditional.
    for (const s of supports) {
        if (!take())
            return finish();
        const next = moved(view, s), before = assessSupport(view, holder, origin), after = assessSupport(next, holder, origin);
        if (p.activated && after.exposedApproaches < before.exposedApproaches && after.adjacentEnemies <= before.adjacentEnemies)
            add('rebuild', [s], origin, before.exposedApproaches, after.exposedApproaches);
    }
    for (const a of advances) {
        const at = a.path.destination, base = assessSupport(view, holder, at), advanced = moved(view, a);
        for (const s of supports) {
            if (!take())
                return finish();
            const prepared = moved(view, s), pre = assessSupport(prepared, holder, at);
            const preValid = validMacroPath(prepared, a.path) && pre.exposedApproaches < base.exposedApproaches && pre.adjacentEnemies <= base.adjacentEnemies;
            if (preValid)
                add('prepare-advance', [s, a], at, base.exposedApproaches, pre.exposedApproaches);
            if (validMacroPath(advanced, s.path)) {
                const post = assessSupport(moved(advanced, s), holder, at);
                if (post.exposedApproaches < base.exposedApproaches && post.adjacentEnemies <= base.adjacentEnemies)
                    add('advance-rebuild', [a, s], at, base.exposedApproaches, post.exposedApproaches);
            }
            if (preValid) {
                const both = moved(prepared, a);
                for (const t of supports) {
                    if (!take())
                        return finish();
                    if (t.player === s.player || !validMacroPath(both, t.path))
                        continue;
                    const final = assessSupport(moved(both, t), holder, at);
                    if (final.exposedApproaches < pre.exposedApproaches && final.adjacentEnemies <= pre.adjacentEnemies)
                        add('prepare-advance-rebuild', [s, a, t], at, base.exposedApproaches, final.exposedApproaches);
                }
            }
        }
    }
    return finish();
}
