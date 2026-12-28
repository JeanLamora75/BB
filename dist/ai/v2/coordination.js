import { coords, neighbors } from '../../index.js';
import { tacticalRole, tacticalFit } from './player-fit.js';
import { DecisionPathCache } from './path-cache.js';
import { zones, eligible, findPaths, SearchBudget } from '../paths.js';
// Evaluate the intended destination, excluding the carrier's former position.
// Local geometry is not a prediction of enemy blitz reach.
export function assessSupport(view, carrierId, destination) {
    const enemy = view.side === 0 ? 1 : 0;
    const projected = { ...view, players: view.players.map(p => p.id === carrierId ? { ...p, cell: destination } : p) };
    const [x, y] = coords(destination);
    const around = neighbors(destination);
    const corners = around.filter(c => { const [u, v] = coords(c); return u !== x && v !== y; });
    const occupiedCorners = corners.filter(c => projected.players.some(p => p.id !== carrierId && p.side === view.side && p.status === 'standing' && p.cell === c));
    const openCorners = corners.filter(c => !projected.players.some(p => p.cell === c));
    const approaches = around.filter(c => !projected.players.some(p => p.side === view.side && p.cell === c));
    // The carrier's own tackle zone is not counted as external support.
    const support = { ...projected, players: projected.players.filter(p => p.id !== carrierId) };
    const coveredApproaches = approaches.filter(c => zones(support, view.side, c) > 0).length;
    return { destination, adjacentEnemies: zones(projected, enemy, destination), occupiedCorners, openCorners, coveredApproaches, exposedApproaches: approaches.length - coveredApproaches };
}
export function chooseSupport(view, carrier, budget, diagnostic, cache = new DecisionPathCache(), rebuild = false) {
    const base = assessSupport(view, carrier.player, carrier.destination);
    if (base.exposedApproaches === 0 || (!rebuild && base.openCorners.length === 0))
        return null;
    const [cx, cy] = coords(carrier.destination);
    const direction = view.attackX === 25 ? 1 : -1;
    const destinations = rebuild ? neighbors(carrier.destination).filter(at => { const [x, y] = coords(at); return !view.players.some(p => p.cell === at) && !(y === cy && (x - cx) * direction > 0); }) : base.openCorners;
    const reserved = new Set([carrier.destination, ...carrier.steps.flatMap(s => s.kind === 'stand' ? [] : [s.to])]);
    const priority = (p) => tacticalRole(p) === 'receiver' ? 0 : tacticalRole(p) === 'blocker' || tacticalRole(p) === 'support' ? 2 : 1;
    const units = view.players.filter(p => p.id !== carrier.player && eligible(view, p)).sort((a, b) => (rebuild ? priority(b) - priority(a) || tacticalFit(b).blocking - tacticalFit(a).blocking : 0) || a.id - b.id);
    let best = null, bestGain = 0;
    for (let i = 0; i < units.length && budget.remaining >= 2; i++) {
        const p = units[i];
        const local = new SearchBudget(Math.max(1, Math.floor(budget.remaining / (units.length - i) / 2)));
        const paths = cache.search(view, p.id, local, true, 'local');
        if (diagnostic && paths.exhausted)
            diagnostic.truncated = true;
        for (let n = 0; n < local.used; n++)
            budget.take();
        for (const path of paths.paths) {
            if (!budget.take()) {
                if (diagnostic)
                    diagnostic.truncated = true;
                break;
            }
            if (path.success !== 1 || !path.steps.length || reserved.has(path.destination) || !destinations.includes(path.destination) || rebuild && zones(view, view.side === 0 ? 1 : 0, path.destination) > 0)
                continue;
            const projected = { ...view, players: view.players.map(q => q.id === p.id ? { ...q, cell: path.destination, status: 'standing' } : q) };
            const next = assessSupport(projected, carrier.player, carrier.destination);
            const improvement = base.exposedApproaches - next.exposedApproaches;
            if (improvement <= 0)
                continue;
            const gain = improvement + (rebuild ? 0.2 * priority(p) : 0);
            if (gain > bestGain || (gain === bestGain && gain > 0 && best && path.spent < best.spent)) {
                best = path;
                bestGain = gain;
            }
        }
    }
    if (diagnostic && units.length > 0 && budget.remaining < 2)
        diagnostic.truncated = true;
    return best;
}
// Support the actual carrier after its activation, not a hypothetical route.
export function choosePostProgressSupport(view, budget, diagnostic, cache = new DecisionPathCache()) {
    if (view.blocked || view.turnover || view.activation || view.bonus || view.ball.kind !== 'held')
        return null;
    const id = view.ball.player;
    const carrier = view.players.find(p => p.id === id && p.side === view.side && p.activated && p.status === 'standing');
    if (!carrier || carrier.cell === null)
        return null;
    return chooseSupport(view, { player: id, destination: carrier.cell, steps: [], spent: 0, success: 1, hasBall: true }, budget, diagnostic, cache, true);
}
// Clear an allied obstruction immediately ahead of the carrier. Verify a
// strictly better certain carrier route on the projected board.
export function chooseCorridor(view, carrierId, baseline, budget, cache = new DecisionPathCache()) {
    if (view.blocked || view.turnover || view.activation || view.bonus || view.ball.kind !== 'held' || view.ball.player !== carrierId)
        return null;
    const carrier = view.players.find(p => p.id === carrierId);
    if (!carrier || carrier.cell === null || !eligible(view, carrier) || carrier.status !== 'standing')
        return null;
    const distance = (at) => Math.abs(coords(at)[0] - view.attackX);
    const origin = carrier.cell;
    const blockers = view.players.filter(p => p.id !== carrierId && eligible(view, p) && neighbors(origin).includes(p.cell) && distance(p.cell) < distance(origin)).sort((a, b) => a.id - b.id);
    let best = null, bestGain = baseline;
    for (const p of blockers) {
        if (budget.remaining < 4)
            break;
        const local = new SearchBudget(Math.floor(budget.remaining / 3));
        const paths = cache.search(view, p.id, local, true, 'local');
        for (let n = 0; n < local.used; n++)
            budget.take();
        for (const path of paths.paths) {
            if (budget.remaining < 3 || !budget.take())
                break;
            if (path.success !== 1 || path.hasBall || path.destination === p.cell || distance(path.destination) < distance(origin) && neighbors(origin).includes(path.destination))
                continue;
            const projected = { ...view, players: view.players.map(q => q.id === p.id ? { ...q, cell: path.destination, status: 'standing', activated: true } : q) };
            const check = new SearchBudget(Math.floor(budget.remaining / 2));
            const routes = findPaths(projected, carrierId, check, true);
            for (let n = 0; n < check.used; n++)
                budget.take();
            for (const route of routes.paths) {
                if (!budget.take())
                    break;
                const gain = distance(origin) - distance(route.destination);
                if (route.hasBall && route.success === 1 && route.steps.some(s => s.kind !== 'stand' && s.to === p.cell) && gain > bestGain && zones(projected, view.side === 0 ? 1 : 0, route.destination) === 0) {
                    bestGain = gain;
                    best = { path, destination: route.destination };
                }
            }
        }
    }
    return best;
}
// Local diagnosis only: no assertion that a full legal path exists.
export function assessCageMobility(view) {
    if (view.ball.kind !== 'held')
        return null;
    const id = view.ball.player;
    const carrier = view.players.find(p => p.id === id && p.side === view.side && p.status === 'standing');
    if (!carrier || carrier.cell === null)
        return null;
    const origin = carrier.cell, enemy = view.side === 0 ? 1 : 0;
    const goal = (at) => Math.abs(coords(at)[0] - view.attackX);
    const forwardCells = neighbors(origin).filter(c => goal(c) < goal(origin));
    const alliedObstructions = forwardCells.filter(c => view.players.some(p => p.side === view.side && p.cell === c));
    const enemyObstructions = forwardCells.filter(c => view.players.some(p => p.side === enemy && p.cell === c));
    const markedForwardCells = forwardCells.filter(c => zones(view, enemy, c) > 0);
    const safeForwardCells = zones(view, enemy, origin) > 0 ? [] : forwardCells.filter(c => !view.players.some(p => p.cell === c) && !markedForwardCells.includes(c));
    const movableAlly = alliedObstructions.some(c => view.players.some(p => p.cell === c && eligible(view, p)));
    const state = safeForwardCells.length ? 'open' : movableAlly || enemyObstructions.length || markedForwardCells.length ? 'needs-clearance' : 'blocked';
    return { state, forwardCells, safeForwardCells, alliedObstructions, enemyObstructions, markedForwardCells, support: assessSupport(view, id, origin) };
}
