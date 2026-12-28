import { zones } from '../paths.js';
import { movementCheck } from '../../match/rules.js';
import { SKILLS } from '../../index.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { terminalValid } from './macro-executor.js';
import { carrierBlockOdds } from './defense.js';
import { createCollectivePlan } from './collective-plan.js';
export function defensivePressure(view, actions, combat, limits = { checks: 4096, intents: 64 }, ledger) {
    for (const n of Object.values(limits))
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid pressure budget');
    const candidates = [];
    let checks = 0, truncated = false;
    const finish = () => {
        const selected = [];
        for (const kind of ['pressure', 'block', 'blitz', 'supported-block', 'supported-blitz']) {
            const a = candidates.find(x => x.kind === kind);
            if (a && selected.length < limits.intents)
                selected.push(a);
        }
        for (const a of candidates)
            if (selected.length < limits.intents && !selected.includes(a))
                selected.push(a);
        return Object.freeze({ intents: Object.freeze(selected), diagnostics: Object.freeze({ checks, truncated: truncated || selected.length < candidates.length, omitted: candidates.length - selected.length, coverage: 'supplied-actions-only' }) });
    };
    if (macroContext(view) !== 'normal' || view.ball.kind !== 'held')
        return finish();
    const id = view.ball.player, holder = view.players.find(p => p.id === id && p.side !== view.side && p.status === 'standing');
    if (!holder || holder.cell === null)
        return finish();
    const cell = holder.cell;
    const take = () => { if (checks >= limits.checks || ledger && !ledger.take('checks')) {
        truncated = true;
        return false;
    } checks++; return true; };
    const moved = (v, a) => ({ ...v, players: v.players.map(p => p.id === a.player ? { ...p, cell: a.path.destination, status: 'standing' } : p) });
    const moves = actions.filter((a) => a.kind === 'move' && a.player === a.path.player && !a.path.hasBall && validMacroPath(view, a.path));
    const losses = (a) => ({ lostLanes: a.destination?.defense?.lostLanes ?? null, lostReceivers: a.destination?.defense?.lostReceivers ?? null, lostPasses: a.destination?.defense?.lostPasses ?? null });
    const odds = (v, a) => {
        const board = moved(v, a), actor = board.players.find(p => p.id === a.player);
        const o = carrierBlockOdds(board, actor, holder), profile = actor.player.profile;
        const gfi = a.kind === 'blitz' ? movementCheck(profile.ag, 0, 0, a.path.spent, profile.ma, profile.skills.includes(SKILLS.Sprint), v.weather).gfi : null;
        const approach = a.path.success * (gfi === null ? 1 : (7 - gfi) / 6);
        return { safeKnockdown: approach * o.success, turnover: 1 - approach + approach * o.turnover };
    };
    for (const a of moves) {
        if (!take())
            return finish();
        const gain = zones(moved(view, a), view.side, cell) - zones(view, view.side, cell);
        if (gain > 0)
            candidates.push(Object.freeze({ kind: 'pressure', first: a, attack: null, plan: null, pressureGain: gain, safeKnockdown: null, turnover: null, ...losses(a), conditional: true }));
    }
    const attacks = combat.filter(a => a.target === id && a.player === a.path.player && !a.path.hasBall && validMacroPath(view, a.path, true) && terminalValid(view, a, true) && (a.kind !== 'blitz' || !view.used.includes('blitz')));
    for (const a of attacks) {
        if (!take())
            return finish();
        candidates.push(Object.freeze({ kind: a.kind, first: a, attack: a, plan: null, pressureGain: 0, ...odds(view, a), ...losses(a), conditional: true }));
    }
    if (view.match)
        for (const a of attacks)
            for (const s of moves) {
                if (!take())
                    return finish();
                if (s.player === a.player)
                    continue;
                const projected = moved(view, s);
                if (!validMacroPath(projected, a.path, true) || !terminalValid(projected, a, true))
                    continue;
                const before = odds(view, a), after = odds(projected, a);
                if (after.safeKnockdown <= before.safeKnockdown && after.turnover >= before.turnover)
                    continue;
                if (ledger && !ledger.take('candidates')) {
                    truncated = true;
                    continue;
                }
                const plan = createCollectivePlan({ id: JSON.stringify(['defensive-support', s.player, s.path.destination, a.kind, a.player, a.path.destination, id]), side: view.side, half: view.match.half, turn: view.match.turns[view.side], objective: 'prevent-score', primary: a.player, tasks: [
                        { id: 'support', actor: s.player, role: 'block-support', dependsOn: [], conditions: [{ kind: 'ball-held', player: id }], destination: s.path.destination, resource: null, actionKind: 'move' },
                        { id: 'attack', actor: a.player, role: 'pressure', dependsOn: ['support'], conditions: [{ kind: 'ball-held', player: id }, { kind: 'actor-at', player: s.player, cell: s.path.destination }], destination: a.path.destination, resource: a.resource, actionKind: a.kind, target: id }
                    ] });
                candidates.push(Object.freeze({ kind: a.kind === 'block' ? 'supported-block' : 'supported-blitz', first: s, attack: a, plan, pressureGain: zones(projected, view.side, cell) - zones(view, view.side, cell), ...after, ...losses(s), conditional: true }));
            }
    return finish();
}
