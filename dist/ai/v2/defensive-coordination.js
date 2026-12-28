import { coords, SKILLS } from '../../index.js';
import { eligible } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { createCollectivePlan } from './collective-plan.js';
import { defensiveScreens } from './defensive-screens.js';
import { defensivePressure } from './defensive-pressure.js';
import { defensiveRecovery } from './defensive-recovery.js';
export function coordinateDefense(view, actions, combat, limits = { pairs: 256, plans: 64 }, ledger) {
    for (const n of Object.values(limits))
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid coordination budget');
    const candidates = [];
    let checks = 0, truncated = false;
    const finish = () => {
        const unique = [...new Map(candidates.map(c => [c.plan.plan.id, c])).values()];
        const selected = [];
        for (const kind of ['support', 'recovery', 'screen-pair', 'support-recover']) {
            const c = unique.find(c => c.kind === kind);
            if (c && selected.length < limits.plans)
                selected.push(c);
        }
        for (const c of unique)
            if (selected.length < limits.plans && !selected.includes(c))
                selected.push(c);
        return Object.freeze({ candidates: Object.freeze(selected), diagnostics: Object.freeze({ checks, truncated: truncated || selected.length < unique.length, omitted: unique.length - selected.length }) });
    };
    if (macroContext(view) !== 'normal' || !view.match)
        return finish();
    const ball = view.ball;
    const holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    if (holder?.side === view.side)
        return finish();
    const pressure = defensivePressure(view, actions, combat, { checks: limits.pairs, intents: limits.plans }, ledger);
    const recovery = defensiveRecovery(view, actions, combat, { checks: limits.pairs, intents: limits.plans }, ledger);
    truncated = pressure.diagnostics.truncated || recovery.diagnostics.truncated;
    for (const i of pressure.intents)
        if (i.plan)
            candidates.push({ kind: 'support', first: i.first, plan: i.plan });
    for (const i of recovery.intents)
        if (i.plan)
            candidates.push({ kind: 'recovery', first: i.first, plan: i.plan });
    const take = () => { if (checks >= limits.pairs || ledger && !ledger.take('checks')) {
        truncated = true;
        return false;
    } checks++; return true; };
    if (!holder || holder.cell === null)
        return finish();
    const anchor = holder.cell;
    const screens = defensiveScreens(view, actions, limits.plans);
    truncated ||= screens.diagnostics.truncated || screens.diagnostics.searchTruncated;
    for (const i of pressure.intents) {
        if (!i.plan || !i.attack || i.first.kind !== 'move')
            continue;
        for (const p of view.players) {
            if (!take())
                return finish();
            if (p.cell === null || !eligible(view, p) || i.plan.plan.tasks.some(t => t.actor === p.id))
                continue;
            const [x, y] = coords(p.cell), [u, v] = coords(anchor);
            if (Math.max(Math.abs(x - u), Math.abs(y - v)) > p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2) + 2)
                continue;
            const base = i.plan.plan;
            if (ledger && !ledger.take('candidates')) {
                truncated = true;
                continue;
            }
            const plan = createCollectivePlan({ ...base, id: JSON.stringify(['support-recover', base.id, p.id]), objective: 'recover', tasks: [...base.tasks, { id: 'recover', actor: p.id, role: 'recovery', dependsOn: ['attack'], conditions: [{ kind: 'ball-loose' }], destination: null, resource: null, actionKind: 'move' }] });
            candidates.push({ kind: 'support-recover', first: i.first, plan });
        }
    }
    for (const a of screens.intents) {
        const first = a.action;
        const projected = { ...view, players: view.players.map(p => p.id === first.player ? { ...p, cell: first.path.destination, status: 'standing', activated: true } : p) };
        for (const b of screens.intents) {
            if (!take())
                return finish();
            const second = b.action;
            if (first.player === second.player || !validMacroPath(projected, second.path))
                continue;
            // Complementary geometric coverage, not a proof of a closed screen.
            if (!b.gained.some(c => !a.gained.includes(c) && !a.lost.includes(c)))
                continue;
            if (ledger && !ledger.take('candidates')) {
                truncated = true;
                continue;
            }
            const plan = createCollectivePlan({ id: JSON.stringify(['screen-pair', first.player, first.path.destination, second.player, second.path.destination]), side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: 'prevent-score', primary: first.player, tasks: [
                    { id: 'first', actor: first.player, role: 'screen', dependsOn: [], conditions: [{ kind: 'ball-held', player: holder.id }], destination: first.path.destination, resource: null, actionKind: 'move' },
                    { id: 'second', actor: second.player, role: 'coverage', dependsOn: ['first'], conditions: [{ kind: 'ball-held', player: holder.id }, { kind: 'actor-at', player: first.player, cell: first.path.destination }], destination: second.path.destination, resource: null, actionKind: 'move' }
                ] });
            candidates.push({ kind: 'screen-pair', first, plan });
        }
    }
    return finish();
}
