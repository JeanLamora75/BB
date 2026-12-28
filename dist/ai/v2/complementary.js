import { coords, neighbors } from '../../index.js';
import { eligible, occupancy, zones } from '../paths.js';
import { tacticalRole, tacticalFit } from './player-fit.js';
import { historicalPassRange, interceptionCandidates, HISTORICAL_PASS_CHART } from '../../match/pass.js';
import { carrierBlockOdds } from './defense.js';
// Count players still on the pitch, including those temporarily down.
export function numericalBalance(view) {
    return view.players.reduce((n, p) => p.cell === null ? n : n + (p.side === view.side ? 1 : -1), 0);
}
// Bounded tactical premium, conditional on a successful knockdown.
export function attritionTargetValue(view, target) {
    if (target.side === view.side || target.cell === null || target.status !== 'standing')
        return 0;
    const ball = view.ball;
    const carrier = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const role = tacticalRole(target);
    let value = 0;
    if (carrier?.cell != null) {
        const [x, y] = coords(target.cell), [ax, ay] = coords(carrier.cell);
        const distance = Math.max(Math.abs(x - ax), Math.abs(y - ay));
        const direction = view.attackX === 25 ? 1 : -1;
        if (carrier.side === view.side) {
            const depth = (x - ax) * direction;
            if (depth >= 0 && depth <= 4 && Math.abs(y - ay) <= 2)
                value += 2;
            if (distance === 1)
                value += 1;
        }
        else {
            if (target.id === carrier.id)
                value += 4;
            else if (distance === 1)
                value += 1.5;
            if (Math.abs(x - (25 - view.attackX)) <= target.player.profile.ma && (role === 'receiver' || role === 'runner' || role === 'blitzer'))
                value += 2;
        }
    }
    if (role === 'blocker' || role === 'blitzer')
        value += 0.5;
    return Math.min(4, value);
}
// Cheap, bounded contact search. No projected dice or team rerolls.
export function chooseAttritionBlock(view, budget) {
    if (view.blocked || view.turnover || view.activation || view.bonus)
        return undefined;
    const ball = view.ball;
    const actors = view.players.filter(p => eligible(view, p) && p.status === 'standing' && !(ball.kind === 'held' && ball.player === p.id)).sort((a, b) => a.id - b.id);
    const opponents = view.players.filter(p => p.side !== view.side && p.status === 'standing' && p.cell !== null).sort((a, b) => a.id - b.id);
    let best;
    let bestValue = -Infinity;
    const carrier = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    for (const p of actors) {
        for (const q of opponents) {
            if (!neighbors(p.cell).includes(q.cell))
                continue;
            if (!budget.take())
                return best;
            const odds = carrierBlockOdds(view, p, q);
            if (odds.turnover > 1 / 9 + 1e-9 || odds.success < 0.5)
                continue;
            const nearBall = carrier?.cell != null ? Math.max(0, 4 - distance(q.cell, carrier.cell)) : 0;
            const value = odds.success * 10 - odds.turnover * 20 + nearBall * 0.5 + odds.success * attritionTargetValue(view, q) + tacticalFit(p).blocking * 0.05;
            if (value > bestValue) {
                bestValue = value;
                best = { kind: 'block', intention: 'ATTRITION_BLOCK', player: p.id, target: q.id, ...odds };
            }
        }
    }
    return best;
}
// One-step repositioning: no dodge, sprint, pickup or speculative sequence.
export function chooseReposition(view, budget) {
    if (view.blocked || view.turnover || view.activation || view.bonus)
        return undefined;
    const ball = view.ball;
    const carrier = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const anchor = ball.kind === 'loose' ? ball.cell : carrier?.cell;
    if (anchor === null || anchor === undefined)
        return undefined;
    const enemy = view.side === 0 ? 1 : 0;
    const own = carrier?.side === view.side;
    const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    const goal = (at) => Math.abs(coords(at)[0] - view.attackX);
    const balance = numericalBalance(view);
    const radius = balance >= 2 ? 6 : balance <= -2 ? 3 : 4;
    const direction = view.attackX === 25 ? 1 : -1;
    const coverage = (player, cell) => neighbors(cell).filter(n => {
        if (distance(n, anchor) > radius)
            return false;
        const depth = (coords(n)[0] - coords(anchor)[0]) * direction;
        if (own ? depth < 0 : depth > 0)
            return false;
        return !view.players.some(q => q.id !== player && q.side === view.side && q.status === 'standing' && q.cell !== null && (q.cell === n || neighbors(q.cell).includes(n)));
    }).length;
    let best;
    const consider = (path, gain, intention) => {
        if (gain <= 0)
            return;
        const actor = view.players.find(p => p.id === path.player);
        if (carrier && actor?.cell != null && intention === 'REPOSITION' && balance !== 0) {
            const delta = coverage(actor.id, path.destination) - coverage(actor.id, actor.cell);
            const approach = distance(actor.cell, anchor) - distance(path.destination, anchor);
            gain += balance >= 2 ? 0.5 * delta : balance <= -2 ? 0.5 * delta + approach : 0;
        }
        if (gain > 0 && (!best || gain > best.gain))
            best = { kind: 'move', intention, path, gain };
    };
    for (const p of view.players.filter(p => eligible(view, p) && p.id !== carrier?.id).sort((a, b) => a.id - b.id)) {
        if (!budget.take())
            return best;
        const at = p.cell, ma = p.player.profile.ma;
        if (p.status === 'prone') {
            if (ma >= 3)
                consider({ player: p.id, destination: at, steps: [{ kind: 'stand' }], spent: 3, success: 1, hasBall: false }, 4, 'STAND_UP');
            continue;
        }
        if (ma < 1 || zones(view, enemy, at) > 0)
            continue;
        // Preserve existing close protection and defensive contact.
        if (distance(at, anchor) <= 2)
            continue;
        const receiver = own && tacticalRole(p) === 'receiver';
        for (const to of neighbors(at)) {
            if (!budget.take())
                return best;
            if (occupancy(view, to) || (ball.kind === 'loose' && to === ball.cell))
                continue;
            const blocker = carrier !== undefined && tacticalRole(p) === 'blocker';
            if (!blocker && zones(view, enemy, to) > 0)
                continue;
            const before = distance(at, anchor), after = distance(to, anchor);
            if (blocker) {
                // Entering a tackle zone from an unmarked square requires no dodge.
                // Prefer a forward flank rather than occupying the carrier's central lane.
                const [ax, ay] = coords(anchor), [tx, ty] = coords(to), [px, py] = coords(at);
                const direction = (view.attackX === 25 ? 1 : -1) * (own ? 1 : -1);
                const position = (x, y) => {
                    const depth = (x - ax) * direction;
                    return -2 * Math.abs(depth - 2) - Math.abs(y - ay) - (own && y === ay ? 3 : 0);
                };
                const contact = zones(view, enemy, to);
                const gain = position(tx, ty) - position(px, py) + Math.min(2, contact);
                if (gain > 0)
                    consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, gain + tacticalFit(p).blocking / 10, 'REPOSITION');
                continue;
            }
            if (carrier && tacticalRole(p) === 'blitzer') {
                const [ax, ay] = coords(anchor), [px, py] = coords(at), [tx, ty] = coords(to);
                const direction = view.attackX === 25 ? 1 : -1;
                const position = (x, y, cell) => {
                    const depth = (x - ax) * direction;
                    const lateral = Math.abs(y - ay);
                    if (own)
                        return 2 * Math.max(0, 6 - Math.abs(depth - 4)) + Math.max(0, 4 - Math.abs(lateral - 3));
                    const reach = Math.max(0, distance(cell, anchor) - ma);
                    return -3 * reach - distance(cell, anchor) + Math.max(0, 3 - Math.abs(lateral - 2));
                };
                const gain = position(tx, ty, to) - position(px, py, at);
                if (gain > 0)
                    consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, gain + tacticalFit(p).mobility / 10, 'REPOSITION');
                continue;
            }
            if (receiver) {
                const range = historicalPassRange(anchor, to);
                if (range === null || view.weather === 'blizzard' && (range === 'long' || range === 'bomb'))
                    continue;
                const interceptors = interceptionCandidates(anchor, to, view.side, view.players.map(q => ({ id: q.id, side: q.side, cell: q.id === p.id ? to : q.cell, tackle: q.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth);
                if (interceptors.length)
                    continue;
                const separation = (cell) => Math.min(5, ...view.players.filter(q => q.side === enemy && q.status === 'standing' && q.cell !== null).map(q => distance(cell, q.cell)));
                const progress = goal(at) - goal(to), space = separation(to) - separation(at);
                if (progress < 0 || space < 0 || progress === 0 && space === 0)
                    continue;
                consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, 3 * progress + 2 * space + tacticalFit(p).receiving / 10, 'REPOSITION');
                continue;
            }
            const role = tacticalRole(p);
            if (carrier && own && (role === 'thrower' || role === 'runner')) {
                const [ax, ay] = coords(anchor);
                const direction = view.attackX === 25 ? 1 : -1;
                const position = (cell) => {
                    const [x, y] = coords(cell), depth = (x - ax) * direction;
                    return -2 * Math.abs(depth - (role === 'thrower' ? -3 : 3)) - Math.abs(Math.abs(y - ay) - 2);
                };
                const range = historicalPassRange(anchor, to);
                if (range === null || view.weather === 'blizzard' && (range === 'long' || range === 'bomb'))
                    continue;
                const interceptors = interceptionCandidates(anchor, to, view.side, view.players.map(q => ({ id: q.id, side: q.side, cell: q.id === p.id ? to : q.cell, tackle: q.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth);
                if (interceptors.length)
                    continue;
                const gain = position(to) - position(at);
                if (gain > 0)
                    consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, gain + (role === 'thrower' ? tacticalFit(p).recovery : tacticalFit(p).mobility) / 10, 'REPOSITION');
                continue;
            }
            if (carrier && !own && (role === 'thrower' || role === 'runner')) {
                // Stay outside immediate contact, ready for a loose ball.
                const gain = Math.abs(before - 3) - Math.abs(after - 3);
                if (gain > 0)
                    consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, gain + tacticalFit(p).recovery / 10, 'REPOSITION');
                continue;
            }
            if (carrier && role === 'support') {
                // Prefer newly covered squares rather than duplicating allied tackle zones.
                const coverage = (cell) => neighbors(cell).filter(n => distance(n, anchor) <= 4 && !view.players.some(q => q.id !== p.id && q.side === view.side && q.status === 'standing' && q.cell !== null && neighbors(q.cell).includes(n))).length;
                const gain = before - after + coverage(to) - coverage(at);
                if (gain > 0)
                    consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, gain, 'REPOSITION');
                continue;
            }
            const gain = before - after;
            // Approach play, or advance into a safe supporting lane on offense.
            const advance = own && after <= before ? Math.max(0, goal(at) - goal(to)) : 0;
            consider({ player: p.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, 2 * gain + advance, 'REPOSITION');
        }
    }
    return best;
}
// Prepare a contact block only when a certain move makes it acceptable.
export function chooseAttritionSupport(view, budget) {
    if (view.blocked || view.turnover || view.activation || view.bonus || view.ball.kind !== 'held')
        return undefined;
    const carrier = view.players.find(p => p.id === (view.ball.kind === 'held' ? view.ball.player : -1));
    if (!carrier || carrier.cell === null)
        return undefined;
    const anchor = carrier.cell, enemy = view.side === 0 ? 1 : 0;
    const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    const actors = view.players.filter(p => eligible(view, p) && p.status === 'standing' && p.id !== carrier.id).sort((a, b) => a.id - b.id);
    const opponents = view.players.filter(p => p.side === enemy && p.status === 'standing' && p.cell !== null).sort((a, b) => a.id - b.id);
    let best;
    for (const attacker of actors)
        for (const target of opponents) {
            if (!neighbors(attacker.cell).includes(target.cell))
                continue;
            if (!budget.take())
                return best;
            const before = carrierBlockOdds(view, attacker, target);
            if (before.success >= 0.5 && before.turnover <= 1 / 9 + 1e-9)
                continue;
            for (const helper of actors) {
                if (helper.id === attacker.id || helper.player.profile.ma < 1 || zones(view, enemy, helper.cell) > 0 || distance(helper.cell, anchor) <= 2)
                    continue;
                for (const to of neighbors(helper.cell)) {
                    if (!neighbors(target.cell).includes(to) || occupancy(view, to))
                        continue;
                    if (!budget.take())
                        return best;
                    const projected = { ...view, players: view.players.map(p => p.id === helper.id ? { ...p, cell: to, activated: true } : p) };
                    const after = carrierBlockOdds(projected, attacker, target);
                    if (after.success < 0.5 || after.turnover > 1 / 9 + 1e-9 || after.success < before.success || after.turnover > before.turnover)
                        continue;
                    const gain = 10 * (after.success - before.success) + 20 * (before.turnover - after.turnover);
                    if (gain > 0 && (!best || gain > best.gain))
                        best = { kind: 'move', intention: 'REPOSITION', path: { player: helper.id, destination: to, steps: [{ kind: 'step', to }], spent: 1, success: 1, hasBall: false }, gain, supportFor: attacker.id };
                }
            }
        }
    return best;
}
