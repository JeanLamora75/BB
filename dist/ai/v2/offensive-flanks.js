import { coords, neighbors } from '../../index.js';
import { zones } from '../paths.js';
import { offensiveProgress } from './offensive-progress.js';
import { buildCorridorMap } from './corridor-map.js';
export function offensiveLane(y) { return y < 4 ? 'upper-wing' : y >= 11 ? 'lower-wing' : 'center'; }
export function offensiveFlanks(view, actions, limit = 64) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid flank budget');
    const intents = [];
    let checks = 0, truncated = false;
    const finish = () => Object.freeze({ intents: Object.freeze(intents), diagnostics: Object.freeze({ checks, truncated, coverage: 'supplied-actions-only' }) });
    if (view.ball.kind !== 'held')
        return finish();
    const holder = view.ball.player, p = view.players.find(q => q.id === holder && q.side === view.side);
    if (!p || p.cell === null)
        return finish();
    const origin = p.cell, enemy = view.side === 0 ? 1 : 0;
    const depth = (at) => 25 - Math.abs(view.attackX - coords(at)[0]);
    const geometry = (v, at) => {
        const corridor = buildCorridorMap(v, at);
        const forwardOpen = neighbors(at).filter(c => depth(c) > depth(at) && corridor.cells[c].open).length;
        const openDepth = Math.max(depth(at), ...corridor.cells.filter(c => c.open && c.connected).map(c => c.depth));
        return { pressure: zones(v, enemy, at), forwardOpen, openDepth };
    };
    const before = geometry(view, origin), from = offensiveLane(coords(origin)[1]);
    const candidates = offensiveProgress(view, actions).intents.filter(i => i.action.player === holder && i.destinationDistance > 0 && i.action.path.destination !== origin);
    // Interleave lane families before expensive geometric checks.
    const groups = ['upper-wing', 'center', 'lower-wing'].map(l => candidates.filter(i => offensiveLane(coords(i.action.path.destination)[1]) === l));
    const ordered = [];
    for (let i = 0; groups.some(g => i < g.length); i++)
        for (const g of groups)
            if (g[i])
                ordered.push(g[i]);
    const cache = new Map();
    for (const i of ordered) {
        const at = i.action.path.destination, to = offensiveLane(coords(at)[1]);
        if (i.progress > 0 && to === 'center' && from === to)
            continue;
        if (checks >= limit) {
            truncated = true;
            break;
        }
        checks++;
        let after = cache.get(at);
        if (!after) {
            const projected = { ...view, players: view.players.map(q => q.id === holder ? { ...q, cell: at, status: 'standing' } : q) };
            after = geometry(projected, at);
            cache.set(at, after);
        }
        const improves = after.pressure < before.pressure || after.forwardOpen > before.forwardOpen || after.openDepth > before.openDepth;
        if (!improves)
            continue;
        const roles = [];
        if (from !== to)
            roles.push('switch-axis');
        if (to !== 'center' && i.progress > 0)
            roles.push('wing-progress');
        if (i.progress === 0)
            roles.push('lateral-detour');
        if (i.progress < 0)
            roles.push('retreat-detour');
        if (!roles.length)
            continue;
        intents.push(Object.freeze({ progress: i, roles: Object.freeze(roles), from, to, pressureBefore: before.pressure, pressureAfter: after.pressure, forwardOpenBefore: before.forwardOpen, forwardOpenAfter: after.forwardOpen, openDepthBefore: before.openDepth, openDepthAfter: after.openDepth, conditional: true }));
    }
    return finish();
}
