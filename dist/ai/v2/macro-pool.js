import { neighbors } from '../../index.js';
import { eligible } from '../paths.js';
import { generateMovementMacros } from './macro-actions.js';
import { generateCombatMacros } from './combat-macros.js';
import { generateTransferMacros } from './transfer-macros.js';
import { generateFoulMacros, macroResources } from './foul-macros.js';
const key = (a) => a.kind === 'end-turn' ? 'end-turn' : JSON.stringify([a.kind, a.player, 'target' in a ? a.target : null, a.path.destination, a.path.steps, a.path.spent, a.path.hasBall, a.path.success]);
const family = (a) => a.kind === 'move' ? (a.outcomes.includes('touchdown') ? 'touchdown' : a.outcomes.includes('recover') ? 'recover' : a.outcomes.includes('stand') ? 'stand' : a.destination?.candidate.progress === undefined ? 'move' : a.destination.candidate.progress > 0 ? 'advance' : a.destination.candidate.progress < 0 ? 'retreat' : 'lateral') : a.kind;
export function diversifyMacros(input, limit = 256) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new Error('Invalid macro limit');
    const unique = [...new Map(input.map(a => [key(a), a])).values()];
    const active = unique.filter((a) => a.kind !== 'end-turn');
    const end = unique.find(a => a.kind === 'end-turn');
    const selected = [], used = new Set(), actors = new Set(), families = new Set(), targets = new Set();
    const targetKey = (a) => 'target' in a ? JSON.stringify([a.kind, a.target]) : JSON.stringify([a.kind, a.path.destination]);
    const add = (a) => { selected.push(a); used.add(a); actors.add(a.player); families.add(family(a)); targets.add(targetKey(a)); };
    // End turn is outside the active-action allowance, even at zero.
    // Preserve scoring alternatives first, one per actor.
    const keys = new Map(active.map(a => [a, key(a)]));
    const ordered = [...active].sort((a, b) => b.movementSuccess - a.movementSuccess || a.movementCost + a.terminalCost - b.movementCost - b.terminalCost || a.player - b.player || keys.get(a).localeCompare(keys.get(b)));
    for (const a of ordered)
        if (selected.length < limit && family(a) === 'touchdown' && !actors.has(a.player))
            add(a);
    // Preserve recovery before general coverage when capacity permits.
    const recovery = ordered.find(a => !used.has(a) && family(a) === 'recover');
    if (recovery && selected.length < limit)
        add(recovery);
    // Cover new actors and families together, then actors, families and targets.
    while (selected.length < limit) {
        const remaining = ordered.filter(a => !used.has(a));
        const next = remaining.find(a => !families.has(family(a)) && !actors.has(a.player)) ?? remaining.find(a => !actors.has(a.player)) ?? remaining.find(a => !families.has(family(a))) ?? remaining.find(a => !targets.has(targetKey(a))) ?? remaining[0];
        if (!next)
            break;
        add(next);
    }
    const count = (items) => { const out = {}; for (const a of items) {
        const k = a.kind;
        out[k] = (out[k] ?? 0) + 1;
    } return Object.freeze(out); };
    const omitted = active.length - selected.length;
    if (end)
        selected.push(end);
    return Object.freeze({ actions: Object.freeze(selected), diagnostics: Object.freeze({ limit, generated: input.length, unique: unique.length, duplicates: input.length - unique.length, omitted, selectionTruncated: omitted > 0, actorsAvailable: new Set(active.map(a => a.player)).size, actorsSelected: actors.size, familiesAvailable: new Set(active.map(family)).size, familiesSelected: families.size, targetsAvailable: new Set(active.map(targetKey)).size, targetsSelected: targets.size, availableByKind: count(unique), selectedByKind: count(selected) }) });
}
export function buildMacroPool(view, pool, limit = 256, bribes, generationLimit = limit, ledger) {
    // Reserve a rolling share for each applicable family; unused quota flows onward.
    const resources = macroResources(view, bribes);
    const ball = view.ball;
    const ownBall = ball?.kind === 'held' && view.players.some(p => p.id === ball.player && p.side === view.side);
    const transferPossible = (ownBall || ball?.kind === 'loose') && (resources.pass || resources.handoff);
    const standingTargets = new Set(view.players.filter(p => p.side !== view.side && p.status === 'standing' && p.cell !== null).flatMap(p => neighbors(p.cell)));
    const foulTargets = new Set(view.players.filter(p => p.side !== view.side && (p.status === 'prone' || p.status === 'stunned') && p.cell !== null).flatMap(p => neighbors(p.cell)));
    const potential = (targets, moving) => {
        const ids = new Set(view.players.filter(p => eligible(view, p) && p.status === 'standing' && p.cell !== null && targets.has(p.cell)).map(p => p.id));
        if (moving)
            for (const e of pool.entries)
                if (targets.has(e.candidate.path.destination))
                    ids.add(e.candidate.path.player);
        return ids;
    };
    const combatActors = potential(standingTargets, resources.blitz), foulActors = potential(foulTargets, resources.foul);
    const families = ['move', 'combat', ...(transferPossible ? ['transfer'] : []), ...(resources.foul ? ['foul'] : [])];
    const run = (name, generate) => {
        if (!ledger)
            return generate();
        const index = families.indexOf(name), remaining = Math.max(1, families.length - index);
        const scope = ledger.child({ candidates: index < 0 ? 0 : Math.ceil(ledger.remaining('candidates') / remaining), checks: index < 0 ? 0 : Math.ceil(ledger.remaining('checks') / remaining) });
        try {
            return generate(scope);
        }
        finally {
            scope.close();
        }
    };
    // Actor-scoped generation preserves the full board for legality and assists.
    const byActor = (scope, generate, actorFilter = () => true) => {
        if (!scope)
            return generate();
        const actors = view.players.filter(p => eligible(view, p) && actorFilter(p.id));
        if (!actors.length)
            return generate(scope);
        const results = [];
        for (let i = 0; i < actors.length; i++) {
            const remaining = actors.length - i;
            const child = scope.child({ checks: Math.ceil(scope.remaining('checks') / remaining), candidates: Math.ceil(scope.remaining('candidates') / remaining) });
            try {
                results.push(generate(child, actors[i].id));
            }
            finally {
                child.close();
            }
        }
        const first = results[0];
        return { ...first, actions: Object.freeze(results.flatMap(r => r.actions)), diagnostics: Object.freeze({ ...first.diagnostics, rejected: results.reduce((n, r) => n + r.diagnostics.rejected, 0), generationOmitted: results.reduce((n, r) => n + r.diagnostics.generationOmitted, 0), generationTruncated: results.some(r => r.diagnostics.generationTruncated) }) };
    };
    const movement = run('move', s => generateMovementMacros(view, pool, s));
    const combat = run('combat', s => byActor(s, (child, id) => generateCombatMacros(view, pool, generationLimit, child, id), id => combatActors.has(id)));
    const transfer = run('transfer', s => byActor(s, (child, id) => generateTransferMacros(view, pool, generationLimit, child, id), id => ball.kind !== 'held' || ball.player === id));
    const foul = run('foul', s => byActor(s, (child, id) => generateFoulMacros(view, pool, bribes, generationLimit, child, id), id => foulActors.has(id)));
    const selected = diversifyMacros([...movement.actions, ...combat.actions, ...transfer.actions, ...foul.actions], limit);
    return Object.freeze({ actions: selected.actions, diagnostics: Object.freeze({ ...selected.diagnostics, generationLimit, generationOmitted: combat.diagnostics.generationOmitted + transfer.diagnostics.generationOmitted + foul.diagnostics.generationOmitted, generationTruncated: movement.diagnostics.generationTruncated || combat.diagnostics.generationTruncated || transfer.diagnostics.generationTruncated || foul.diagnostics.generationTruncated, context: movement.diagnostics.context, searchTruncated: pool.diagnostics.searchTruncated, destinationSelectionTruncated: pool.diagnostics.selectionTruncated, unknownCells: pool.diagnostics.unknownCells, resources: foul.diagnostics.resources, passChartQualified: transfer.diagnostics.passChartQualified, rejected: movement.diagnostics.rejected + combat.diagnostics.rejected + transfer.diagnostics.rejected + foul.diagnostics.rejected }) });
}
