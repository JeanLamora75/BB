import { coords, SKILLS } from '../../index.js';
import { eligible, zones } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { terminalValid } from './macro-executor.js';
import { createCollectivePlan } from './collective-plan.js';
import { assessSupport } from './coordination.js';
const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
export function recoveryPhase(view) {
    if (macroContext(view) !== 'normal')
        return 'unresolved';
    if (view.ball.kind === 'loose')
        return 'recover';
    if (view.ball.kind !== 'held')
        return 'unresolved';
    const id = view.ball.player, p = view.players.find(p => p.id === id);
    return !p || p.cell === null ? 'unresolved' : p.side === view.side ? 'offense' : 'defend';
}
export function defensiveRecovery(view, actions, combat, limits = { checks: 4096, intents: 64 }, ledger) {
    for (const n of Object.values(limits))
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid recovery budget');
    const phase = recoveryPhase(view);
    const candidates = [];
    let checks = 0, truncated = false;
    const finish = () => {
        const selected = [];
        for (const kind of ['pickup', 'pickup-cover', 'prepare-recovery', 'dislodge-recover']) {
            const a = candidates.find(x => x.kind === kind);
            if (a && selected.length < limits.intents)
                selected.push(a);
        }
        for (const a of candidates)
            if (selected.length < limits.intents && !selected.includes(a))
                selected.push(a);
        return Object.freeze({ phase, intents: Object.freeze(selected), diagnostics: Object.freeze({ checks, truncated: truncated || selected.length < candidates.length, omitted: candidates.length - selected.length, coverage: 'supplied-actions-only' }) });
    };
    if (phase !== 'recover' && phase !== 'defend')
        return finish();
    const ball = view.ball, holderId = ball.kind === 'held' ? ball.player : null;
    const holder = holderId === null ? undefined : view.players.find(p => p.id === holderId);
    const anchor = ball.kind === 'loose' ? ball.cell : holder?.cell;
    if (anchor == null)
        return finish();
    const enemy = view.side === 0 ? 1 : 0;
    const moves = actions.filter((a) => a.kind === 'move' && a.player === a.path.player && validMacroPath(view, a.path));
    const take = () => { if (checks >= limits.checks || ledger && !ledger.take('checks')) {
        truncated = true;
        return false;
    } checks++; return true; };
    const goal = (at) => Math.abs(view.attackX - coords(at)[0]);
    const moved = (v, a) => ({ ...v, players: v.players.map(p => p.id === a.player ? { ...p, cell: a.path.destination, status: 'standing', activated: true } : p) });
    const add = (kind, first, recoverer, plan, at, success, pressure) => candidates.push(Object.freeze({ kind, first, recoverer, plan, goalDistance: at === null ? null : goal(at), conditionalSuccess: success, pressure, conditional: true }));
    if (phase === 'recover') {
        const pickups = moves.filter(a => a.path.hasBall);
        for (const a of pickups) {
            if (!take())
                return finish();
            add('pickup', a, a.player, null, a.path.destination, a.path.success, zones(moved(view, a), enemy, a.path.destination));
        }
        if (view.match)
            for (const a of pickups)
                for (const s of moves) {
                    if (!take())
                        return finish();
                    if (s.player === a.player || s.path.hasBall || a.outcomes.includes('touchdown'))
                        continue;
                    const projected = { ...moved(view, a), ball: { kind: 'held', player: a.player } };
                    if (!validMacroPath(projected, s.path))
                        continue;
                    const before = assessSupport(projected, a.player, a.path.destination), after = assessSupport(moved(projected, s), a.player, a.path.destination);
                    if (after.exposedApproaches >= before.exposedApproaches)
                        continue;
                    if (ledger && !ledger.take('candidates')) {
                        truncated = true;
                        continue;
                    }
                    const plan = createCollectivePlan({ id: JSON.stringify(['pickup-cover', a.player, a.path.destination, s.player, s.path.destination]), side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: 'recover', primary: a.player, tasks: [
                            { id: 'pickup', actor: a.player, role: 'recovery', dependsOn: [], conditions: [{ kind: 'ball-loose' }], destination: a.path.destination, resource: null, actionKind: 'move' },
                            { id: 'cover', actor: s.player, role: 'protector', dependsOn: ['pickup'], conditions: [{ kind: 'ball-held', player: a.player }], destination: s.path.destination, resource: null, actionKind: 'move' }
                        ] });
                    add('pickup-cover', a, a.player, plan, a.path.destination, a.path.success, zones(projected, enemy, a.path.destination));
                }
    }
    else if (holder) {
        for (const a of moves) {
            if (!take())
                return finish();
            const p = view.players.find(p => p.id === a.player);
            if (!p || p.cell === null || a.path.hasBall || distance(a.path.destination, anchor) > 2 || distance(a.path.destination, anchor) >= distance(p.cell, anchor))
                continue;
            add('prepare-recovery', a, a.player, null, a.path.destination, null, zones(moved(view, a), enemy, a.path.destination));
        }
        if (view.match)
            for (const a of combat) {
                if (a.target !== holder.id || a.player !== a.path.player || !validMacroPath(view, a.path, true) || !terminalValid(view, a, true) || a.kind === 'blitz' && view.used.includes('blitz'))
                    continue;
                for (const p of view.players) {
                    if (!take())
                        return finish();
                    if (p.id === a.player || p.cell === null || !eligible(view, p) || distance(p.cell, anchor) > p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2) + 2)
                        continue;
                    if (ledger && !ledger.take('candidates')) {
                        truncated = true;
                        continue;
                    }
                    const plan = createCollectivePlan({ id: JSON.stringify(['recovery-after-combat', a.kind, a.player, a.path.destination, p.id, holder.id]), side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: 'recover', primary: a.player, tasks: [
                            { id: 'attack', actor: a.player, role: 'pressure', dependsOn: [], conditions: [{ kind: 'ball-held', player: holder.id }], destination: a.path.destination, resource: a.resource, actionKind: a.kind, target: holder.id },
                            { id: 'recover', actor: p.id, role: 'recovery', dependsOn: ['attack'], conditions: [{ kind: 'ball-loose' }], destination: null, resource: null, actionKind: 'move' }
                        ] });
                    add('dislodge-recover', a, p.id, plan, null, null, null);
                }
            }
    }
    return finish();
}
