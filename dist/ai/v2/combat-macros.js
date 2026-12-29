import { coords, neighbors, SKILLS } from '../../index.js';
import { blockPlan } from '../../match/block.js';
import { movementCheck } from '../../match/rules.js';
import { blockPlayers } from '../block-evaluation.js';
import { eligible } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
export function generateCombatMacros(view, pool, limit = Number.MAX_SAFE_INTEGER, ledger, actorId) {
    const actions = [];
    const context = macroContext(view);
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid generation limit');
    let rejected = 0, omitted = 0, exhausted = false;
    const check = () => { if (!ledger || ledger.take('checks'))
        return true; exhausted = true; return false; };
    const counts = {};
    const initial = ledger?.remaining('candidates') ?? Number.MAX_SAFE_INTEGER;
    const balanced = !view.used.includes('blitz');
    const quota = (kind) => balanced && ledger ? (kind === 'block' ? Math.ceil(initial / 2) : Math.floor(initial / 2)) : initial;
    let redistribution = false;
    const deferred = [];
    const admit = (kind) => { if ((counts[kind] ?? 0) >= Math.min(limit, redistribution ? initial : quota(kind))) {
        omitted++;
        return false;
    } if (ledger && !ledger.take('candidates')) {
        exhausted = true;
        omitted++;
        return false;
    } counts[kind] = (counts[kind] ?? 0) + 1; return true; };
    const blitzAvailable = !view.used.includes('blitz');
    if (context === 'normal') {
        const board = blockPlayers(view);
        const enemies = board.filter(p => p.side !== view.side && p.standing && p.cell !== null);
        const add = (path, entry, kind) => {
            if (actorId !== undefined && path.player !== actorId)
                return;
            if (!enemies.some(t => neighbors(path.destination).includes(t.cell)))
                return;
            if (!check())
                return;
            if (!validMacroPath(view, path, true)) {
                rejected++;
                return;
            }
            if (path.hasBall && coords(path.destination)[0] === view.attackX)
                return;
            const actor = view.players.find(p => p.id === path.player);
            const profile = actor.player.profile, sprint = profile.skills.includes(SKILLS.Sprint);
            if (kind === 'blitz' && path.spent >= profile.ma + (sprint ? 3 : 2))
                return;
            const gfi = kind === 'blitz' ? movementCheck(profile.ag, 0, 0, path.spent, profile.ma, sprint, view.weather).gfi : null;
            const projected = board.map(p => p.id === path.player ? { ...p, cell: path.destination, standing: true, tackle: true } : p);
            for (const target of enemies.filter(t => neighbors(path.destination).includes(t.cell))) {
                if (!check())
                    break;
                if (!neighbors(path.destination).includes(target.cell))
                    continue;
                const emit = () => {
                    if (!admit(kind))
                        return;
                    const plan = blockPlan(projected, path.player, target.id);
                    const common = { player: path.player, path, movementCost: path.spent, movementSuccess: path.success, destination: entry, searchTruncated: entry?.candidate.searchTruncated ?? false, target: target.id, plan: Object.freeze({ ...plan, offensive: Object.freeze([...plan.offensive]), defensive: Object.freeze([...plan.defensive]) }), terminalGfi: gfi, terminalGfiSuccessWithoutReroll: gfi === null ? 1 : (7 - gfi) / 6 };
                    if (kind === 'block')
                        actions.push(Object.freeze({ ...common, kind: 'block', resource: null, terminalCost: 0 }));
                    else
                        actions.push(Object.freeze({ ...common, kind: 'blitz', resource: 'blitz', terminalCost: 1 }));
                };
                if (ledger && (counts[kind] ?? 0) >= quota(kind) && deferred.length < initial) {
                    deferred.push(emit);
                    continue;
                }
                emit();
            }
        };
        for (const p of view.players) {
            if (!eligible(view, p) || p.status !== 'standing' || p.cell === null)
                continue;
            const path = Object.freeze({ player: p.id, destination: p.cell, steps: Object.freeze([]), spent: 0, success: 1, hasBall: view.ball.kind === 'held' && view.ball.player === p.id });
            add(path, null, 'block');
            if (blitzAvailable)
                add(path, null, 'blitz');
        }
        if (blitzAvailable)
            for (const entry of pool.entries) {
                const path = entry.candidate.path;
                if (!path.steps.length || entry.candidate.player !== path.player || entry.candidate.at !== path.destination) {
                    rejected++;
                    continue;
                }
                add(path, entry, 'blitz');
            }
    }
    redistribution = true;
    for (const emit of deferred) {
        if (!ledger?.remaining('candidates') || !check()) {
            omitted++;
            continue;
        }
        emit();
    }
    return Object.freeze({ actions: Object.freeze(actions), diagnostics: Object.freeze({ context, blitzAvailable, rejected, generationOmitted: omitted, generationTruncated: omitted > 0 || exhausted, searchTruncated: pool.diagnostics.searchTruncated, selectionTruncated: pool.diagnostics.selectionTruncated }) });
}
