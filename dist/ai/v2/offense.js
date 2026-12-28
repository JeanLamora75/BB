import { offensivePreferences, offensivePositionPreference } from './offensive-tactics.js';
import { recoveryPriority } from './player-fit.js';
import { coords } from '../../index.js';
import { DecisionPathCache } from './path-cache.js';
import { eligible, SearchBudget, zones } from '../paths.js';
import { chooseTransfer, chooseReceiverPreparation } from './transfer.js';
import { chooseSupport, choosePostProgressSupport, chooseCorridor, assessCageMobility } from './coordination.js';
import { strategicPolicy } from './strategy.js';
import { analyzeContext, scoringHorizon } from './context.js';
import { chooseBreachAttack, chooseBreachSupport } from './breach.js';
// Pure selection. Probabilities are conditional path estimates, not engine guarantees.
export function chooseOffense(view, budget, allowSupport = true, cache = new DecisionPathCache(), preferredBreach, preferredReceiver, preferredCorridor, exploitOpening = false, stalledTurns = 0, exploitReception = false, allowRedistribution = true) {
    if (view.blocked || view.turnover)
        return { kind: 'end', reason: 'blocked' };
    const context = analyzeContext(view);
    if (view.bonus || view.activation || (context.possession !== 'own' && context.possession !== 'loose'))
        return { kind: 'end', reason: 'unsupported-context' };
    if (!budget.remaining)
        return { kind: 'end', reason: 'budget-exhausted' };
    const carrier = view.players.find(p => p.id === context.carrierId);
    if (context.possession === 'own' && carrier?.activated && carrier.cell !== null) {
        const diagnostic = { truncated: false };
        const support = choosePostProgressSupport(view, budget, diagnostic, cache);
        if (support)
            return { kind: 'move', intention: 'PROTECT_BALL', path: support, horizon: null, exposure: zones(view, view.side === 0 ? 1 : 0, carrier.cell), supportFor: carrier.cell };
        return { kind: 'end', reason: diagnostic.truncated || !budget.remaining ? 'budget-exhausted' : 'no-useful-action' };
    }
    const strategy = strategicPolicy(context);
    const tactic = offensivePreferences(view);
    const advanceMinimum = tactic && !strategy.accelerate ? Math.max(strategy.advanceMinimum, 0.5 + (50 - tactic.parameters.risk) / 200) : strategy.advanceMinimum;
    const enemy = view.side === 0 ? 1 : 0;
    const distance = (at) => Math.abs(coords(at)[0] - view.attackX);
    const ball = view.ball;
    const units = view.players.filter(p => eligible(view, p) &&
        (context.possession === 'loose' || p.id === context.carrierId));
    units.sort((a, b) => {
        if (ball.kind !== 'loose')
            return a.id - b.id;
        return recoveryPriority(view, a, ball.cell) - recoveryPriority(view, b, ball.cell) || a.id - b.id;
    });
    // Reserve receiver evaluations before searching carrier paths.
    const transferReserve = !exploitReception && context.possession === 'own' ? Math.min(Math.floor(budget.remaining / 4), view.players.filter(p => p.side === view.side && p.id !== context.carrierId && p.status === 'standing' && p.cell !== null).length) : 0;
    // Reserve a bounded share for collective objectives before path expansion.
    const preparationReserve = !exploitReception && allowSupport && strategy.allowPreparation && context.possession === 'own' ? Math.floor((budget.remaining - transferReserve) / 3) : 0;
    const reserve = transferReserve + preparationReserve;
    const candidates = [];
    let truncated = false;
    for (let i = 0; i < units.length; i++) {
        const p = units[i];
        if (budget.remaining - reserve < 2) {
            truncated = true;
            break;
        }
        // Reserve work for candidate evaluation and subsequent players.
        const share = Math.floor((budget.remaining - reserve) / (units.length - i));
        const local = new SearchBudget(Math.max(1, Math.floor(share / 2)));
        const result = cache.search(view, p.id, local);
        for (let n = 0; n < local.used; n++)
            budget.take();
        truncated ||= result.exhausted;
        for (const path of result.paths) {
            if (budget.remaining <= reserve || !budget.take()) {
                truncated = true;
                break;
            }
            if (!path.hasBall || path.success <= 0)
                continue;
            const goal = distance(path.destination);
            const intention = goal === 0 ? 'SCORE' : context.possession === 'loose' ? 'RECOVER_BALL' : 'ADVANCE_BALL';
            if (intention === 'ADVANCE_BALL' && goal >= distance(p.cell))
                continue;
            // Initial conservative risk policy; urgent scoring can accept more risk.
            if (path.success < (intention === 'SCORE' ? strategy.scoreMinimum : intention === 'RECOVER_BALL' ? strategy.recoveryMinimum : advanceMinimum))
                continue;
            candidates.push({ kind: 'move', intention, path,
                horizon: scoringHorizon(goal, 0, p.player.profile.ma),
                exposure: zones(view, enemy, path.destination) });
        }
    }
    const rank = (c) => c.intention === 'SCORE' ? 0 : c.intention === 'RECOVER_BALL' ? 1 : 2;
    candidates.sort((a, b) => {
        const certainScore = (c) => c.intention === 'SCORE' && c.path.success === 1;
        return Number(certainScore(b)) - Number(certainScore(a)) ||
            rank(a) - rank(b) ||
            (strategy.accelerate && a.intention === 'ADVANCE_BALL' && b.intention === 'ADVANCE_BALL' ? distance(a.path.destination) - distance(b.path.destination) : 0) || b.path.success - a.path.success ||
            (a.horizon ?? Infinity) - (b.horizon ?? Infinity) ||
            (tactic && a.intention === 'ADVANCE_BALL' && b.intention === 'ADVANCE_BALL' ?
                (distance(a.path.destination) - distance(b.path.destination)) * tactic.parameters.tempo / 100 +
                    offensivePositionPreference(view, b.path.destination, b.exposure) - offensivePositionPreference(view, a.path.destination, a.exposure) : 0) ||
            a.exposure - b.exposure ||
            distance(a.path.destination) - distance(b.path.destination) ||
            a.path.spent - b.path.spent || a.path.player - b.path.player || a.path.destination - b.path.destination;
    });
    const best = candidates[0];
    // Re-evaluate the real board after clearance; never assume a knockdown.
    if ((exploitOpening || stalledTurns >= 1) && context.possession === 'own' && best?.intention !== 'SCORE') {
        const safe = candidates.filter(c => c.intention === 'ADVANCE_BALL' && c.path.success === 1 && c.exposure === 0)
            .sort((a, b) => distance(a.path.destination) - distance(b.path.destination) || a.path.spent - b.path.spent || a.path.destination - b.path.destination);
        const route = safe[0];
        if (route)
            return route;
    }
    if (exploitReception && best)
        return best;
    if (preferredCorridor !== undefined && context.possession === 'own' && best?.intention === 'ADVANCE_BALL') {
        const route = candidates.find(c => c.intention === 'ADVANCE_BALL' && c.path.destination === preferredCorridor && c.path.success === 1 && distance(c.path.destination) <= distance(best.path.destination) && c.exposure <= best.exposure);
        if (route)
            return route;
    }
    if (preferredBreach && strategy.allowPreparation && context.possession === 'own' && carrier && carrier.cell !== null && best?.intention !== 'SCORE' && budget.remaining >= 16) {
        const baseline = best ? distance(carrier.cell) - distance(best.path.destination) : 0;
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const attack = chooseBreachAttack(view, local, baseline, strategy.attackMinimum, strategy.turnoverMaximum, cache, preferredBreach);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (attack)
            return attack;
    }
    const mobility = context.possession === 'own' ? assessCageMobility(view) : null;
    const earlyClearance = Boolean(stalledTurns < 2 && allowSupport && strategy.allowPreparation && carrier && carrier.cell !== null && best?.intention !== 'SCORE' && mobility?.state === 'needs-clearance' && mobility.alliedObstructions.length > 0 && (!best || best.path.success < 1 || distance(carrier.cell) - distance(best.path.destination) <= 1) && budget.remaining >= 8);
    if (earlyClearance && carrier && carrier.cell !== null) {
        const baseline = best?.path.success === 1 ? distance(carrier.cell) - distance(best.path.destination) : 0;
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const corridor = chooseCorridor(view, carrier.id, baseline, local, cache);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (corridor)
            return { kind: 'move', intention: 'CLEAR_CORRIDOR', path: corridor.path, horizon: null, exposure: zones(view, enemy, corridor.destination), supportFor: corridor.destination };
    }
    const earlyBreach = Boolean(stalledTurns < 2 && strategy.allowPreparation && carrier && carrier.cell !== null && best?.intention !== 'SCORE' && mobility?.state === 'needs-clearance' && (mobility.enemyObstructions.length > 0 || mobility.markedForwardCells.length > 0) && (!best || best.path.success < 1 || distance(carrier.cell) - distance(best.path.destination) <= 1) && budget.remaining >= 16);
    if (earlyBreach && carrier && carrier.cell !== null) {
        const baseline = best?.path.success === 1 ? distance(carrier.cell) - distance(best.path.destination) : 0;
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const attack = chooseBreachAttack(view, local, baseline, strategy.attackMinimum, strategy.turnoverMaximum, cache);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (attack)
            return attack;
        if (allowSupport && budget.remaining >= 16) {
            const assistBudget = new SearchBudget(Math.floor(budget.remaining / 3));
            const assist = chooseBreachSupport(view, assistBudget, baseline, strategy.attackMinimum, strategy.turnoverMaximum, cache);
            for (let n = 0; n < assistBudget.used; n++)
                budget.take();
            if (assist)
                return { kind: 'move', intention: 'PREPARE_BREACH', path: assist.path, horizon: null, exposure: zones(view, enemy, assist.path.destination), supportFor: assist.attacker, breachTarget: assist.target };
        }
    }
    if (context.possession === 'own' && best?.intention !== 'SCORE') {
        const acceptable = (transfer) => !best || transfer.kind === 'handoff' || !tactic || tactic.parameters.passing === null ||
            (strategy.accelerate ? (transfer.projectedGain ?? transfer.advance) : (transfer.projectedGain ?? transfer.advance) * (0.5 + tactic.parameters.passing / 100)) >= distance(carrier.cell) - distance(best.path.destination);
        if (preferredReceiver !== undefined) {
            const planned = chooseTransfer(view, budget, best?.path, preferredReceiver);
            if (planned && acceptable(planned))
                return planned;
        }
        const transfer = chooseTransfer(view, budget, best?.path, undefined, allowRedistribution && stalledTurns >= 2);
        if (transfer && (!best || transfer.kind === 'handoff' || !tactic || tactic.parameters.passing === null ||
            (strategy.accelerate ? transfer.advance : transfer.advance * (0.5 + tactic.parameters.passing / 100)) >= distance(carrier.cell) - distance(best.path.destination)))
            return transfer;
    }
    if (!earlyClearance && allowSupport && strategy.allowPreparation && context.possession === 'own' && carrier && carrier.cell !== null && best?.intention !== 'SCORE' && budget.remaining >= 8) {
        const baseline = best ? distance(carrier.cell) - distance(best.path.destination) : 0;
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const corridor = chooseCorridor(view, carrier.id, baseline, local, cache);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (corridor)
            return { kind: 'move', intention: 'CLEAR_CORRIDOR', path: corridor.path, horizon: null, exposure: zones(view, enemy, corridor.destination), supportFor: corridor.destination };
    }
    if (allowSupport && strategy.allowPreparation && context.possession === 'own' && best?.intention !== 'SCORE' && budget.remaining >= 8) {
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const preparation = chooseReceiverPreparation(view, local, best?.path, cache);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (preparation)
            return { kind: 'move', intention: 'PREPARE_RECEIVER', path: preparation.path, horizon: null, exposure: zones(view, enemy, preparation.path.destination), supportFor: preparation.path.destination };
    }
    if (!earlyBreach && strategy.allowPreparation && context.possession === 'own' && carrier && carrier.cell !== null && best?.intention !== 'SCORE' && budget.remaining >= 16) {
        const baseline = best ? distance(carrier.cell) - distance(best.path.destination) : 0;
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const attack = chooseBreachAttack(view, local, baseline, strategy.attackMinimum, strategy.turnoverMaximum, cache);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (attack)
            return attack;
        if (allowSupport) {
            const assistBudget = new SearchBudget(Math.floor(budget.remaining / 2));
            const assist = chooseBreachSupport(view, assistBudget, baseline, strategy.attackMinimum, strategy.turnoverMaximum, cache);
            for (let n = 0; n < assistBudget.used; n++)
                budget.take();
            if (assist)
                return { kind: 'move', intention: 'PREPARE_BREACH', path: assist.path, horizon: null, exposure: zones(view, enemy, assist.path.destination), supportFor: assist.attacker, breachTarget: assist.target };
        }
    }
    // Never postpone a scoring attempt or recovery for a support move.
    // Reserve at least half the remaining budget for the carrier's next search.
    if (stalledTurns === 0 && allowSupport && strategy.allowPreparation && (!tactic || tactic.parameters.protection >= 50 || tactic.parameters.cohesion >= 50) && best?.intention === 'ADVANCE_BALL' && best.path.success === 1 && context.turnsRemaining !== 1 && budget.remaining >= 8) {
        const local = new SearchBudget(Math.floor(budget.remaining / 2));
        const support = chooseSupport(view, best.path, local, undefined, cache);
        for (let n = 0; n < local.used; n++)
            budget.take();
        if (support)
            return { kind: 'move', intention: 'PROTECT_BALL', path: support, horizon: best.horizon, exposure: best.exposure, supportFor: best.path.destination };
    }
    return best ?? { kind: 'end', reason: truncated || !budget.remaining ? 'budget-exhausted' : 'no-useful-action' };
}
