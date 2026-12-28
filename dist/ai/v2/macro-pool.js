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
    const movement = run('move', s => generateMovementMacros(view, pool, s));
    const combat = run('combat', s => generateCombatMacros(view, pool, generationLimit, s));
    const transfer = run('transfer', s => generateTransferMacros(view, pool, generationLimit, s));
    const foul = run('foul', s => generateFoulMacros(view, pool, bribes, generationLimit, s));
    const selected = diversifyMacros([...movement.actions, ...combat.actions, ...transfer.actions, ...foul.actions], limit);
    return Object.freeze({ actions: selected.actions, diagnostics: Object.freeze({ ...selected.diagnostics, generationLimit, generationOmitted: combat.diagnostics.generationOmitted + transfer.diagnostics.generationOmitted + foul.diagnostics.generationOmitted, generationTruncated: movement.diagnostics.generationTruncated || combat.diagnostics.generationTruncated || transfer.diagnostics.generationTruncated || foul.diagnostics.generationTruncated, context: movement.diagnostics.context, searchTruncated: pool.diagnostics.searchTruncated, destinationSelectionTruncated: pool.diagnostics.selectionTruncated, unknownCells: pool.diagnostics.unknownCells, resources: foul.diagnostics.resources, passChartQualified: transfer.diagnostics.passChartQualified, rejected: movement.diagnostics.rejected + combat.diagnostics.rejected + transfer.diagnostics.rejected + foul.diagnostics.rejected }) });
}
