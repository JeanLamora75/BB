import { HISTORICAL_PASS_CHART, historicalPassRange } from '../../match/pass.js';
import { coords, neighbors, SKILLS } from '../../index.js';
import { chooseRetryV2, retryPolicyV2 } from './rerolls.js';
import { eligible } from '../paths.js';
import { blockOutcome } from '../../match/block.js';
import { legalPushSquares, planPush } from '../../match/push.js';
// Resolve actual dice using the independent V2 retry policy.
export function settleMovement(d, intention, match) {
    for (let i = 0; d.pending && i < 2048; i++) {
        d.resolveFailure(chooseRetryV2(d, intention, match));
    }
    if (d.pending)
        throw new Error('V2: résolution réglementaire incomplète');
}
export function validStep(d, path, step) {
    const p = d.player(path.player);
    if (p.cell === null)
        return false;
    const profile = p.player.profile;
    if (step.kind === 'stand')
        return p.status === 'prone' && (!d.activation || p.spent === 0) && profile.ma >= 3;
    if (p.status !== 'standing' || d.occupant(step.to) !== -1)
        return false;
    const spent = d.activation ? p.spent : 0;
    const limit = profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
    if (step.kind === 'step')
        return spent < limit && neighbors(p.cell).includes(step.to);
    const [x, y] = coords(p.cell), [u, v] = coords(step.to);
    const distance = Math.max(Math.abs(x - u), Math.abs(y - v));
    return profile.skills.includes(SKILLS.Leap) && (!d.activation || !p.leapUsed) && spent + 2 <= limit && distance >= 1 && distance <= 2;
}
// Execute one activation only; caller owns turn termination and replanning.
export function executeOffensiveMove(d, decision, match) {
    const initial = d.tacticalView(), side = d.side, bonus = d.bonusActive, path = decision.path;
    let steps = 0;
    const result = (reason) => ({ reason, steps });
    if (initial.blocked || initial.turnover || initial.activation || bonus)
        return result('blocked');
    const actor = initial.players.find(p => p.id === path.player);
    if (!actor || !eligible(initial, actor) || !path.steps.length)
        return result('invalidated');
    const ball = initial.ball;
    const blitz = decision.kind === 'blitz';
    const breach = decision.intention === 'OPEN_BREACH';
    const defensive = !breach && (blitz || 'gain' in decision);
    if (blitz && (initial.used.includes('blitz') || decision.path.spent >= actor.player.profile.ma || ball.kind !== 'held' || (!breach && ball.player !== decision.target)))
        return result('invalidated');
    const support = breach || decision.intention === 'PREPARE_BREACH' || decision.intention === 'PROTECT_BALL' || decision.intention === 'CLEAR_CORRIDOR' || decision.intention === 'PREPARE_RECEIVER';
    const complementary = decision.intention === 'REPOSITION' || decision.intention === 'STAND_UP';
    if (complementary && (blitz || path.hasBall || (ball.kind === 'held' && ball.player === path.player) || path.success !== 1))
        return result('invalidated');
    if (!complementary && (support ? !(ball.kind === 'held' && ball.player !== path.player && initial.players.some(p => p.id === ball.player && p.side === side)) : defensive ? !(ball.kind === 'held' && initial.players.some(p => p.id === ball.player && p.side !== side)) : ball.kind !== 'loose' && !(ball.kind === 'held' && ball.player === path.player)))
        return result('invalidated');
    if (decision.kind === 'blitz') {
        const target = initial.players.find(p => p.id === decision.target);
        if (!target || target.side === side || target.status !== 'standing' || target.cell === null || !neighbors(path.destination).includes(target.cell))
            return result('invalidated');
    }
    // Validate the first step before consuming an activation.
    if (!validStep(d, path, path.steps[0]))
        return result('invalidated');
    d.begin(path.player, blitz ? 'blitz' : 'move');
    let invalidated = false;
    for (const step of path.steps) {
        if (d.scorer !== null || d.closed || d.turnover || d.side !== side || d.bonusActive !== bonus || d.tacticalView().blocked)
            break;
        const current = d.tacticalView();
        if (current.activation?.id !== path.player || !validStep(d, path, step)) {
            invalidated = true;
            break;
        }
        const before = current.ball;
        if (step.kind === 'stand')
            d.stand();
        else if (step.kind === 'step')
            d.step(step.to);
        else
            d.leap(step.to);
        settleMovement(d, decision.intention, match);
        steps++;
        if (d.turnover || d.scorer !== null || d.closed || d.side !== side)
            break;
        const after = d.tacticalView(), p = d.player(path.player);
        if (step.kind !== 'stand' && p.cell !== step.to) {
            invalidated = true;
            break;
        }
        if (before.kind === 'held' && !(after.ball.kind === 'held' && after.ball.player === before.player)) {
            invalidated = true;
            break;
        }
        if (before.kind === 'loose' && after.ball.kind === 'held' && after.ball.player !== path.player) {
            invalidated = true;
            break;
        }
        if (before.kind === 'loose' && after.ball.kind === 'loose' && before.cell !== after.ball.cell) {
            invalidated = true;
            break;
        }
        if (after.ball.kind !== 'held' && after.ball.kind !== 'loose') {
            invalidated = true;
            break;
        }
        if (after.ball.kind === 'held' && after.ball.player === path.player && p.cell !== null && coords(p.cell)[0] === after.attackX)
            break;
    }
    if (decision.kind === 'blitz' && !invalidated && steps === path.steps.length && !d.turnover && !d.closed && d.scorer === null && d.side === side && !d.tacticalView().blocked) {
        const v = d.tacticalView(), a = v.players.find(p => p.id === path.player), b = v.players.find(p => p.id === decision.target);
        if (b && a.cell !== null && b.cell !== null && b.status === 'standing' && b.side !== side && neighbors(a.cell).includes(b.cell) && v.ball.kind === 'held' && (breach ? v.players.some(p => p.id === v.ball.player && p.side === side && p.id !== a.id) : v.ball.player === b.id) && d.player(a.id).spent < a.player.profile.ma) {
            d.startBlock(b.id);
            settleMovement(d, decision.intention, match);
            if (d.blockPending)
                resolveCarrierBlock(d, v, a, b, match, decision.intention);
            steps++;
        }
        else
            invalidated = true;
    }
    if (d.activation?.id === path.player && !d.turnover && !d.closed && d.scorer === null && d.side === side && !d.tacticalView().blocked)
        d.finishAction();
    d.assertConsistent();
    if (d.scorer !== null)
        return result('score');
    if (d.turnover)
        return result('turnover');
    if (d.closed || d.side !== side || d.bonusActive !== bonus)
        return result('phase-change');
    if (d.tacticalView().blocked || d.activation)
        return result('blocked');
    return result(invalidated || steps !== path.steps.length + (blitz ? 1 : 0) ? 'invalidated' : 'completed');
}
export function executeDefensiveBlock(d, decision, match) {
    const v = d.tacticalView(), side = d.side;
    const result = (reason, steps = 0) => ({ reason, steps });
    if (v.blocked || v.turnover || v.activation || v.bonus)
        return result('blocked');
    const a = v.players.find(p => p.id === decision.player), b = v.players.find(p => p.id === decision.target);
    if (!a || !b || !eligible(v, a) || a.status !== 'standing' || b.status !== 'standing' || b.side === side || b.cell === null ||
        !neighbors(a.cell).includes(b.cell) || (decision.intention === 'ATTRITION_BLOCK' && v.ball.kind === 'held' && v.ball.player === a.id) || (decision.intention !== 'ATTRITION_BLOCK' && (v.ball.kind !== 'held' || (decision.intention === 'OPEN_BREACH' ? !v.players.some(p => p.id === v.ball.player && p.side === side && p.id !== a.id) : v.ball.player !== b.id))))
        return result('invalidated');
    d.begin(a.id, 'block');
    d.startBlock(b.id);
    resolveCarrierBlock(d, v, a, b, match, decision.intention);
    if (d.scorer !== null)
        return result('score', 1);
    if (d.turnover)
        return result('turnover', 1);
    if (d.closed || d.side !== side)
        return result('phase-change', 1);
    if (d.tacticalView().blocked || d.activation)
        return result('blocked', 1);
    return result('completed', 1);
}
export function resolveCarrierBlock(d, v, a, b, match, intention) {
    const side = v.side;
    let pending = d.blockPending;
    if (!pending)
        throw new Error('V2: blocage absent');
    let outcomes = pending.faces.map(f => blockOutcome(f, a.player.profile.skills, b.player.profile.skills));
    const rank = (o) => o.attackerDown ? -10 : o.defenderDown ? 3 : o.push ? 1 : 0;
    let index = 0;
    for (let i = 1; i < outcomes.length; i++)
        if (pending.plan.chooser === side ? rank(outcomes[i]) > rank(outcomes[index]) : rank(outcomes[i]) < rank(outcomes[index]))
            index = i;
    if (outcomes[index].attackerDown && !pending.retried && d.tacticalView().teamRerollAvailable && d.rerolls[side] > 0) {
        const margin = match ? match.score[side] - match.score[side === 0 ? 1 : 0] : 0;
        const safe = [0, 1, 2, 2, 3, 4].filter(f => !blockOutcome(f, a.player.profile.skills, b.player.profile.skills).attackerDown).length / 6;
        const chance = pending.plan.chooser === side ? 1 - (1 - safe) ** pending.plan.dice : safe ** pending.plan.dice;
        if (retryPolicyV2({ failed: true, skill: false, team: true, stock: d.rerolls[side], remaining: match ? Math.max(1, (match.turnsPerHalf ?? 8) + 1 - match.turns[side]) : 8, trailing: margin < 0, leading: margin > 0, chance, intention, ballAction: false, unactivated: v.players.filter(p => p.side === side && !p.activated && p.cell !== null).length, check: 'block' }) === 'team') {
            d.rerollBlock();
            pending = d.blockPending;
            outcomes = pending.faces.map(f => blockOutcome(f, a.player.profile.skills, b.player.profile.skills));
            index = 0;
            for (let i = 1; i < outcomes.length; i++)
                if (pending.plan.chooser === side ? rank(outcomes[i]) > rank(outcomes[index]) : rank(outcomes[i]) < rank(outcomes[index]))
                    index = i;
        }
    }
    let choices = [];
    if (outcomes[index].push) {
        const players = v.players.flatMap(p => p.cell === null ? [] : [{ id: p.id, side: p.side, cell: p.cell, standing: p.status === 'standing' }]);
        // Follow only legal choices; avoid exploring invalid prefixes.
        const visited = new Set();
        const chain = (from, id) => {
            if (visited.has(id) || id === a.id)
                return false;
            const target = players.find(p => p.id === id);
            visited.add(id);
            const options = legalPushSquares(from, target.cell, players);
            for (let i = 0; i < options.length; i++) {
                const dest = options[i].cell;
                choices.push(i);
                const next = dest === null ? undefined : players.find(p => p.cell === dest);
                if (!next || chain(target.cell, next.id))
                    return true;
                choices.pop();
            }
            visited.delete(id);
            return false;
        };
        if (!chain(a.cell, b.id))
            throw new Error('V2: poussée légale non trouvée');
        planPush(players, a.id, b.id, choices, false, null, b.id);
    }
    d.resolveBlock(pending.plan.chooser, index, choices, false);
    settleMovement(d, intention, match);
    d.assertConsistent();
}
export function executeTransfer(d, decision, match) {
    const v = d.tacticalView(), side = d.side;
    const result = (reason, steps = 0) => ({ reason, steps });
    if (v.blocked || v.turnover || v.activation || v.bonus)
        return result('blocked');
    const a = v.players.find(p => p.id === decision.player), b = v.players.find(p => p.id === decision.target);
    if (!a || !b || !eligible(v, a) || a.status !== 'standing' || b.status !== 'standing' || a.cell === null || b.cell === null || b.side !== side || v.ball.kind !== 'held' || v.ball.player !== a.id || v.used.includes(decision.kind))
        return result('invalidated');
    if (a.id === b.id)
        return result('invalidated');
    if (decision.kind === 'handoff' && !neighbors(a.cell).includes(b.cell))
        return result('invalidated');
    if (decision.kind === 'pass') {
        const range = historicalPassRange(a.cell, b.cell);
        if (range === null || v.weather === 'blizzard' && (range === 'long' || range === 'bomb'))
            return result('invalidated');
    }
    d.begin(a.id, decision.kind);
    if (decision.kind === 'handoff')
        d.handoff(b.id);
    else {
        d.declarePass(b.cell, 'historical-chart-v1', HISTORICAL_PASS_CHART.interceptionWidth);
        const choices = [...d.interceptionOptions].sort((a, b) => a - b);
        if (choices.length)
            d.chooseInterception(side === 0 ? 1 : 0, choices[0]);
    }
    settleMovement(d, decision.intention, match);
    d.assertConsistent();
    if (d.scorer !== null)
        return result('score', 1);
    if (d.turnover)
        return result('turnover', 1);
    if (d.closed || d.side !== side)
        return result('phase-change', 1);
    if (d.tacticalView().blocked || d.activation)
        return result('blocked', 1);
    return result('completed', 1);
}
