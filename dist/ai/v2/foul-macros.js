import { coords, neighbors } from '../../index.js';
import { eligible, zones } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
export function macroResources(view, bribes) {
    const normal = macroContext(view) === 'normal';
    const available = (resource) => normal && !view.used.includes(resource);
    return Object.freeze({ blitz: available('blitz'), pass: available('pass'), handoff: available('handoff'), foul: available('foul'), teamReroll: normal && view.teamRerollAvailable, bribes: bribes?.[view.side] ?? null });
}
export function generateFoulMacros(view, pool, bribes, limit = Number.MAX_SAFE_INTEGER, ledger, actorId) {
    const actions = [], context = macroContext(view), resources = macroResources(view, bribes);
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid generation limit');
    let rejected = 0, omitted = 0, exhausted = false;
    const check = () => { if (!ledger || ledger.take('checks'))
        return true; exhausted = true; return false; };
    const counts = {};
    const admit = (kind) => { if ((counts[kind] ?? 0) >= limit) {
        omitted++;
        return false;
    } if (ledger && !ledger.take('candidates')) {
        exhausted = true;
        omitted++;
        return false;
    } counts[kind] = (counts[kind] ?? 0) + 1; return true; };
    if (resources.foul) {
        const enemy = view.side === 0 ? 1 : 0;
        const targets = view.players.filter(p => p.side === enemy && p.cell !== null && (p.status === 'prone' || p.status === 'stunned'));
        const add = (path, entry) => {
            if (actorId !== undefined && path.player !== actorId)
                return;
            const adjacent = targets.filter(t => neighbors(path.destination).includes(t.cell));
            if (!adjacent.length)
                return;
            if (!check())
                return;
            if (!validMacroPath(view, path, true)) {
                rejected++;
                return;
            }
            if (path.hasBall && coords(path.destination)[0] === view.attackX)
                return;
            const projected = { ...view, players: view.players.map(p => p.id === path.player ? { ...p, cell: path.destination, status: 'standing' } : p) };
            const assists = (side, at, exclude) => Object.freeze(projected.players.filter(p => p.side === side && p.id !== exclude && p.status === 'standing' && p.cell !== null && neighbors(at).includes(p.cell) && zones(projected, side === 0 ? 1 : 0, p.cell) === 0).map(p => p.id).sort((a, b) => a - b));
            for (const target of adjacent) {
                if (!check())
                    break;
                if (target.side !== enemy || target.cell === null || (target.status !== 'prone' && target.status !== 'stunned') || !neighbors(path.destination).includes(target.cell))
                    continue;
                if (!admit('foul'))
                    continue;
                const offensive = assists(view.side, target.cell, path.player), defensive = assists(enemy, path.destination, target.id), armor = target.player.profile.av;
                let breaks = 0, detected = 0;
                for (let x = 1; x <= 6; x++)
                    for (let y = 1; y <= 6; y++) {
                        const broken = x + y + offensive.length - defensive.length > armor;
                        if (broken)
                            breaks++;
                        detected += x === y ? 1 : broken ? 1 / 6 : 0;
                    }
                actions.push(Object.freeze({ kind: 'foul', resource: 'foul', terminalCost: 0, player: path.player, path, movementCost: path.spent, movementSuccess: path.success, destination: entry, searchTruncated: entry?.candidate.searchTruncated ?? false, target: target.id, targetStatus: target.status, offensive, defensive, armor, armorBreakWithoutReroll: breaks / 36, detectionWithoutBribe: detected / 36, bribes: resources.bribes }));
            }
        };
        for (const p of view.players)
            if (eligible(view, p) && p.status === 'standing' && p.cell !== null)
                add(Object.freeze({ player: p.id, destination: p.cell, steps: Object.freeze([]), spent: 0, success: 1, hasBall: view.ball.kind === 'held' && view.ball.player === p.id }), null);
        for (const entry of pool.entries) {
            const path = entry.candidate.path;
            if (!path.steps.length || entry.candidate.player !== path.player || entry.candidate.at !== path.destination) {
                rejected++;
                continue;
            }
            add(path, entry);
        }
    }
    return Object.freeze({ actions: Object.freeze(actions), diagnostics: Object.freeze({ context, resources, rejected, generationOmitted: omitted, generationTruncated: omitted > 0 || exhausted, searchTruncated: pool.diagnostics.searchTruncated, selectionTruncated: pool.diagnostics.selectionTruncated }) });
}
