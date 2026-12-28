import { coords, neighbors, SKILLS } from '../../index.js';
import { historicalPassRange, HISTORICAL_PASS_CHART } from '../../match/pass.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { settleMovement, validStep, resolveCarrierBlock } from './executor.js';
import { policyRetry, policyBlock, policyContinuation, policyBribe } from './combat-policy.js';
import { chooseRetryV2 } from './rerolls.js';
export function terminalValid(v, m, projected) {
    const a = v.players.find(p => p.id === m.player), b = v.players.find(p => p.id === m.target);
    if (!a || !b || a.id === b.id || b.cell === null || a.cell === null)
        return false;
    const at = projected ? m.path.destination : a.cell;
    const held = projected ? m.path.hasBall : v.ball.kind === 'held' && v.ball.player === a.id;
    if (!projected && a.status !== 'standing' || held && coords(at)[0] === v.attackX)
        return false;
    if (m.kind === 'block' || m.kind === 'blitz') {
        if (b.side === a.side || b.status !== 'standing' || !neighbors(at).includes(b.cell))
            return false;
        if (m.kind === 'block')
            return m.path.steps.length === 0 && a.status === 'standing';
        const p = a.player.profile;
        return (projected ? m.path.spent : a.spent) < p.ma + (p.skills.includes(SKILLS.Sprint) ? 3 : 2);
    }
    if (m.kind === 'foul')
        return b.side !== a.side && (b.status === 'prone' || b.status === 'stunned') && neighbors(at).includes(b.cell);
    if (!held || b.side !== a.side || b.status !== 'standing' || at === b.cell)
        return false;
    if (m.kind === 'handoff')
        return neighbors(at).includes(b.cell);
    const range = historicalPassRange(at, b.cell);
    return range !== null && !(v.weather === 'blizzard' && (range === 'long' || range === 'bomb'));
}
// One macro only. Existing dice policies are provisional; caller replans.
// Never catches regulatory exceptions as successful execution.
export function executeMacro(d, m, match, policy) {
    const initial = d.tacticalView(), side = d.side, context = macroContext(initial);
    let steps = 0;
    const result = (reason) => ({ reason, steps });
    if (m.kind === 'end-turn') {
        if (context !== 'normal' && context !== 'turnover')
            return result('blocked');
        d.endTurn();
        d.assertConsistent();
        return result('phase-change');
    }
    if (context !== 'normal')
        return result('blocked');
    if (m.player !== m.path.player || !validMacroPath(initial, m.path, m.kind !== 'move'))
        return result('invalidated');
    if (m.kind !== 'move' && ((m.kind !== 'block' && initial.used.includes(m.kind)) || !terminalValid(initial, m, true)))
        return result('invalidated');
    const intention = 'MACRO_ACTION';
    const settle = () => {
        if (!policy) {
            settleMovement(d, intention, match);
            return;
        }
        for (let i = 0; d.pending && i < 2048; i++)
            d.resolveFailure(policyRetry(d, m, match, policy) ?? chooseRetryV2(d, intention, match));
        if (d.pending)
            throw new Error('Unresolved policy check');
    };
    d.begin(m.player, m.kind);
    const stopped = () => d.scorer !== null || d.closed || d.turnover || d.side !== side || d.bonusActive || d.tacticalView().blocked;
    let invalid = false;
    for (const step of m.path.steps) {
        if (stopped())
            break;
        if (d.activation?.id !== m.player || !validStep(d, m.path, step)) {
            invalid = true;
            break;
        }
        const before = d.tacticalView().ball;
        if (step.kind === 'stand')
            d.stand();
        else if (step.kind === 'step')
            d.step(step.to);
        else
            d.leap(step.to);
        settle();
        steps++;
        if (stopped())
            break;
        const after = d.tacticalView().ball;
        if (step.kind !== 'stand' && d.player(m.player).cell !== step.to) {
            invalid = true;
            break;
        }
        if (before.kind === 'held' && !(after.kind === 'held' && after.player === before.player) || before.kind === 'loose' && !(after.kind === 'loose' && after.cell === before.cell || after.kind === 'held' && after.player === m.player)) {
            invalid = true;
            break;
        }
    }
    if (!stopped() && !invalid && steps === m.path.steps.length) {
        const v = d.tacticalView();
        if (d.activation?.id !== m.player || d.player(m.player).cell !== m.path.destination || m.path.hasBall !== (v.ball.kind === 'held' && v.ball.player === m.player))
            invalid = true;
        else if (m.kind !== 'move') {
            if (!terminalValid(v, m, false))
                invalid = true;
            else {
                if (m.kind === 'block' || m.kind === 'blitz') {
                    d.startBlock(m.target);
                    settle();
                    if (d.blockPending && policy && policyBlock(d, m, match, policy))
                        settle();
                    else if (d.blockPending) {
                        const current = d.tacticalView();
                        resolveCarrierBlock(d, current, current.players.find(p => p.id === m.player), current.players.find(p => p.id === m.target), match, intention);
                    }
                }
                else if (m.kind === 'handoff') {
                    d.handoff(m.target);
                    settle();
                }
                else if (m.kind === 'pass') {
                    d.declarePass(d.player(m.target).cell, 'historical-chart-v1', HISTORICAL_PASS_CHART.interceptionWidth);
                    const options = [...d.interceptionOptions].sort((a, b) => a - b);
                    if (options.length)
                        d.chooseInterception(side === 0 ? 1 : 0, options[0]);
                    settle();
                }
                else if (m.kind === 'foul') {
                    d.foul(m.target);
                    if (d.foulPending !== null)
                        d.resolveEjection(policy ? policyBribe(d, match, policy) : false);
                    settle();
                }
                steps++;
            }
        }
    }
    let continuationSteps = 0;
    if (policy && m.kind === 'blitz' && !invalid && !stopped() && d.activation?.id === m.player) {
        const path = policyContinuation(d, policy);
        if (path)
            for (const step of path.steps) {
                if (stopped())
                    break;
                if (d.activation?.id !== m.player || !validStep(d, path, step) || step.kind === 'stand') {
                    invalid = true;
                    break;
                }
                const before = d.tacticalView().ball;
                if (step.kind === 'step')
                    d.step(step.to);
                else
                    d.leap(step.to);
                settle();
                continuationSteps++;
                steps++;
                if (stopped())
                    break;
                if (d.player(m.player).cell !== step.to) {
                    invalid = true;
                    break;
                }
                const v = d.tacticalView(), after = v.ball;
                if (before.kind === 'held' && !(after.kind === 'held' && after.player === before.player) || before.kind === 'loose' && !(after.kind === 'loose' && after.cell === before.cell || after.kind === 'held' && after.player === m.player)) {
                    invalid = true;
                    break;
                }
                if (v.ball.kind === 'held' && v.ball.player === m.player && coords(step.to)[0] === v.attackX)
                    break;
            }
    }
    if (!stopped() && d.activation?.id === m.player)
        d.finishAction();
    d.assertConsistent();
    if (d.scorer !== null)
        return result('score');
    if (d.turnover)
        return result('turnover');
    if (d.closed || d.side !== side || d.bonusActive)
        return result('phase-change');
    if (d.tacticalView().blocked || d.activation)
        return result('blocked');
    return result(invalid || steps !== m.path.steps.length + (m.kind === 'move' ? 0 : 1) + continuationSteps ? 'invalidated' : 'completed');
}
