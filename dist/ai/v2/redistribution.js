import { coords, cell } from '../../index.js';
import { eligible, zones, SearchBudget } from '../paths.js';
import { DecisionPathCache } from './path-cache.js';
import { tacticalRole } from './player-fit.js';
// Local forward corridor: count marked or occupied cells in a three-wide,
// four-deep strip. This is immediate pressure, not enemy future reach.
export function flankPressure(v, at) {
    const [x, y] = coords(at), direction = v.attackX > x ? 1 : -1, enemy = v.side === 0 ? 1 : 0;
    let pressure = 0, count = 0;
    for (let depth = 1; depth <= 4; depth++)
        for (let lateral = -1; lateral <= 1; lateral++) {
            const u = x + direction * depth, w = y + lateral;
            if (u < 0 || u > 25 || w < 0 || w > 14)
                continue;
            const square = cell(u, w);
            count++;
            if (zones(v, enemy, square) > 0 || v.players.some(p => p.cell === square))
                pressure++;
        }
    return count ? pressure / count : 0;
}
// Conditional on successful reception. Only evaluate a still available receiver.
export function assessRedistribution(v, receiver, budget, cache = new DecisionPathCache()) {
    if (v.blocked || v.turnover || v.activation || v.bonus || v.ball.kind !== 'held')
        return null;
    const id = v.ball.player, carrier = v.players.find(p => p.id === id), target = v.players.find(p => p.id === receiver);
    if (!carrier || carrier.side !== v.side || carrier.cell === null || !eligible(v, carrier) || carrier.status !== 'standing' || !target || target.id === id || target.cell === null || target.status !== 'standing' || !eligible(v, target))
        return null;
    const enemy = v.side === 0 ? 1 : 0;
    if (zones(v, enemy, target.cell) > 0)
        return null;
    const dist = (at) => Math.abs(coords(at)[0] - v.attackX);
    const origin = carrier.cell, to = target.cell, advance = dist(origin) - dist(to);
    const projected = { ...v, ball: { kind: 'held', player: receiver }, players: v.players.map(p => p.id === id ? { ...p, activated: true } : p) };
    const local = new SearchBudget(Math.floor(budget.remaining / 2));
    const paths = cache.search(projected, receiver, local, true, 'local');
    for (let n = 0; n < local.used; n++)
        budget.take();
    let route = null;
    for (const p of paths.paths) {
        if (!budget.take())
            break;
        if (!p.hasBall || p.success !== 1 || dist(p.destination) >= dist(to) || zones(projected, enemy, p.destination) > 0)
            continue;
        if (!route || dist(p.destination) < dist(route.destination) || dist(p.destination) === dist(route.destination) && p.spent < route.spent)
            route = p;
    }
    if (!route)
        return null;
    const projectedGain = dist(origin) - dist(route.destination);
    if (projectedGain <= 0)
        return null;
    return { receiver, advance, projectedGain, flankGain: Math.abs(coords(origin)[1] - coords(to)[1]) >= 2 ? Math.max(0, flankPressure(v, origin) - flankPressure(projected, route.destination)) : 0, lateralShift: Math.abs(coords(origin)[1] - coords(to)[1]), role: tacticalRole(target), route };
}
