import { coords, neighbors } from '../../index.js';
import { eligible, zones, findPaths, SearchBudget } from '../paths.js';
// A knockdown removes tackle zones, not occupancy. This is a geometric
// opportunity only: neither a legal block nor a successful route is assumed.
export function analyzeBreaches(view, budget) {
    if (view.blocked || view.turnover || view.activation || view.bonus || view.ball.kind !== 'held')
        return [];
    const id = view.ball.player;
    const carrier = view.players.find(p => p.id === id);
    if (!carrier || carrier.cell === null || carrier.status !== 'standing' || !eligible(view, carrier))
        return [];
    const origin = carrier.cell;
    const distance = (at) => Math.abs(coords(at)[0] - view.attackX);
    const [x, y] = coords(origin);
    const enemy = view.side === 0 ? 1 : 0;
    const reach = carrier.player.profile.ma;
    const occupied = new Set(view.players.flatMap(p => p.cell === null ? [] : [p.cell]));
    const targets = [];
    const opponents = view.players.filter(p => p.side === enemy && p.status === 'standing' && p.cell !== null)
        .sort((a, b) => { const [ax, ay] = coords(a.cell), [bx, by] = coords(b.cell); return Math.max(Math.abs(ax - x), Math.abs(ay - y)) - Math.max(Math.abs(bx - x), Math.abs(by - y)) || a.id - b.id; });
    for (const p of opponents) {
        if (!budget.take())
            break;
        const cell = p.cell;
        const relevant = neighbors(cell).filter(at => {
            const [u, v] = coords(at);
            return !occupied.has(at) && distance(at) < distance(origin) && Math.max(Math.abs(u - x), Math.abs(v - y)) <= reach;
        });
        const releasedCells = [];
        let coverageReduction = 0;
        for (const at of relevant) {
            if (!budget.take())
                break;
            const coverage = zones(view, enemy, at);
            if (coverage > 0) {
                coverageReduction++;
                if (coverage === 1)
                    releasedCells.push(at);
            }
        }
        if (coverageReduction > 0)
            targets.push({ target: p.id, cell, releasedCells: releasedCells.sort((a, b) => a - b), coverageReduction, adjacentToCarrier: neighbors(origin).includes(cell) });
    }
    return targets.sort((a, b) => b.releasedCells.length - a.releasedCells.length || b.coverageReduction - a.coverageReduction || a.target - b.target);
}
import { DecisionPathCache } from './path-cache.js';
import { carrierBlockOdds } from './defense.js';
import { tacticalFit } from './player-fit.js';
// Compare a conditional knockdown projection against actual known progress.
// Keep the fallen defender on its square; real pushes are resolved by Drive.
export function chooseBreachAttack(view, budget, baseline, minimum, maximum, cache = new DecisionPathCache(), preferred) {
    if (view.ball.kind !== 'held')
        return;
    const id = view.ball.player, carrier = view.players.find(p => p.id === id);
    if (!carrier || carrier.cell === null)
        return;
    const origin = carrier.cell, distance = (at) => Math.abs(coords(at)[0] - view.attackX);
    const local = new SearchBudget(Math.floor(budget.remaining / 4));
    const targets = analyzeBreaches(view, local);
    for (let i = 0; i < local.used; i++)
        budget.take();
    let best, value = 0;
    const actors = view.players.filter(p => p.id !== id && eligible(view, p)).sort((a, b) => tacticalFit(b).blocking - tacticalFit(a).blocking || a.id - b.id);
    const evaluate = (actor, target, path) => {
        if (budget.remaining < 4 || !budget.take())
            return;
        const projected = path ? { ...view, players: view.players.map(p => p.id === actor.id ? { ...p, cell: path.destination, status: 'standing' } : p) } : view;
        const a = projected.players.find(p => p.id === actor.id);
        const odds = carrierBlockOdds(projected, a, target);
        const probability = path?.success ?? 1, success = probability * odds.success, turnover = 1 - probability + probability * odds.turnover;
        if (success < minimum || turnover > maximum + 1e-9)
            return;
        const fallen = { ...projected, players: projected.players.map(p => p.id === target.id ? { ...p, status: 'prone' } : p.id === actor.id ? { ...p, activated: true } : p) };
        const check = new SearchBudget(Math.floor(budget.remaining / 2));
        const routes = findPaths(fallen, id, check, true);
        for (let i = 0; i < check.used; i++)
            budget.take();
        for (const route of routes.paths) {
            if (!budget.take())
                break;
            if (!route.hasBall || route.success !== 1 || zones(fallen, view.side === 0 ? 1 : 0, route.destination) > 0)
                continue;
            const gain = distance(origin) - distance(route.destination) - baseline;
            if (gain <= 0 || gain * success <= value)
                continue;
            value = gain * success;
            best = path ? { kind: 'blitz', intention: 'OPEN_BREACH', path, target: target.id, success, turnover } : { kind: 'block', intention: 'OPEN_BREACH', player: actor.id, target: target.id, success, turnover };
        }
    };
    for (const t of targets) {
        const target = view.players.find(p => p.id === t.target);
        for (const actor of actors) {
            if (budget.remaining < 4)
                break;
            if ((!preferred || (actor.id === preferred.attacker && target.id === preferred.target)) && actor.status === 'standing' && neighbors(actor.cell).includes(t.cell))
                evaluate(actor, target);
        }
    }
    if (best || preferred || view.used.includes('blitz'))
        return best;
    for (const actor of actors) {
        if (budget.remaining < 8)
            break;
        const search = new SearchBudget(Math.floor(budget.remaining / 3));
        const paths = cache.search(view, actor.id, search, true, 'local');
        for (let i = 0; i < search.used; i++)
            budget.take();
        for (const path of paths.paths) {
            if (!budget.take())
                break;
            if (!path.steps.length || path.hasBall || path.spent >= actor.player.profile.ma || path.success < 0.75)
                continue;
            for (const t of targets) {
                if (!budget.take())
                    break;
                if (neighbors(path.destination).includes(t.cell))
                    evaluate(actor, view.players.find(p => p.id === t.target), path);
            }
        }
    }
    return best;
}
// One certain assist, followed by a fresh decision on the real board.
// Never reserve an activation by pretending the block has already happened.
export function chooseBreachSupport(view, budget, baseline, minimum, maximum, cache = new DecisionPathCache()) {
    if (view.ball.kind !== 'held')
        return;
    const id = view.ball.player, carrier = view.players.find(p => p.id === id);
    if (!carrier || carrier.cell === null)
        return;
    const origin = carrier.cell, distance = (at) => Math.abs(coords(at)[0] - view.attackX);
    const local = new SearchBudget(Math.floor(budget.remaining / 4));
    const targets = analyzeBreaches(view, local);
    for (let i = 0; i < local.used; i++)
        budget.take();
    const actors = view.players.filter(p => p.id !== id && eligible(view, p)).sort((a, b) => a.id - b.id);
    let best, value = 0;
    for (const t of targets) {
        const target = view.players.find(p => p.id === t.target);
        for (const attacker of actors) {
            if (!budget.take())
                return best;
            if (attacker.status !== 'standing' || !neighbors(attacker.cell).includes(t.cell))
                continue;
            const before = carrierBlockOdds(view, attacker, target);
            if (before.success >= minimum && before.turnover <= maximum + 1e-9)
                continue;
            for (const helper of actors) {
                if (helper.id === attacker.id || budget.remaining < 8)
                    continue;
                const search = new SearchBudget(Math.floor(budget.remaining / 3));
                const paths = cache.search(view, helper.id, search, true, 'local');
                for (let i = 0; i < search.used; i++)
                    budget.take();
                for (const path of paths.paths) {
                    if (!budget.take())
                        return best;
                    if (path.success !== 1 || path.hasBall || !path.steps.length || !neighbors(path.destination).includes(t.cell))
                        continue;
                    const projected = { ...view, players: view.players.map(p => p.id === helper.id ? { ...p, cell: path.destination, status: 'standing', activated: true } : p) };
                    const after = carrierBlockOdds(projected, attacker, target);
                    if (after.success < minimum || after.turnover > maximum + 1e-9 || after.success <= before.success || after.turnover > before.turnover)
                        continue;
                    const fallen = { ...projected, players: projected.players.map(p => p.id === target.id ? { ...p, status: 'prone' } : p.id === attacker.id ? { ...p, activated: true } : p) };
                    const check = new SearchBudget(Math.floor(budget.remaining / 2));
                    const routes = findPaths(fallen, id, check, true);
                    for (let i = 0; i < check.used; i++)
                        budget.take();
                    for (const route of routes.paths) {
                        if (!budget.take())
                            return best;
                        if (!route.hasBall || route.success !== 1 || zones(fallen, view.side === 0 ? 1 : 0, route.destination) > 0)
                            continue;
                        const gain = distance(origin) - distance(route.destination) - baseline;
                        if (gain <= 0 || gain * after.success <= value)
                            continue;
                        value = gain * after.success;
                        best = { path, attacker: attacker.id, target: target.id, gain };
                    }
                }
            }
        }
    }
    return best;
}
