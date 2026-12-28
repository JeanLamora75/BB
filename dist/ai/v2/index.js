import { coords } from '../../index.js';
import { DecisionPathCache } from './path-cache.js';
import { SearchBudget, eligible } from '../paths.js';
import { chooseOffense } from './offense.js';
import { chooseReposition, chooseAttritionBlock, chooseAttritionSupport } from './complementary.js';
import { chooseDefense, analyzeThreat } from './defense.js';
import { analyzeContext } from './context.js';
import { executeDefensiveBlock, executeOffensiveMove, executeTransfer } from './executor.js';
// Reserve up to four offensive activation slots. A fixed initial-budget
// quantum prevents successive allocations from shrinking geometrically.
// Recovery, defense and prepared follow-ups retain their previous allowance.
export function decisionAllowance(remaining, initial, available, ordinaryOffense, followUp) {
    if (available <= 1 || followUp === 'receiver')
        return remaining;
    if (followUp === 'breach')
        return Math.ceil(remaining * 2 / 3);
    if (!ordinaryOffense)
        return Math.ceil(remaining / 2);
    return Math.min(remaining, Math.max(Math.ceil(initial / 4), Math.ceil(remaining / Math.min(4, available))));
}
// Participation reserve policy. Activated by the controller when the
// complementary selector is available; both phases share one hard budget.
export const PARTICIPATION_TARGET = 0.8;
export const COMPLEMENTARY_SHARE = 0.4;
export function participationBudget(initial, remaining, eligibleAtStart, activated, available, urgent) {
    const target = Math.ceil(eligibleAtStart * PARTICIPATION_TARGET);
    const missing = Math.max(0, target - activated);
    const reserve = urgent || missing === 0 || available === 0 ? 0 : Math.min(remaining, Math.floor(initial * COMPLEMENTARY_SHARE));
    return { target, missing, reserve, primary: remaining - reserve, complementary: remaining };
}
// Experimental offensive controller; not the default match controller.
export function playTurnV2(d, budget, match, stalledTurns = 0) {
    const side = d.side, bonus = d.bonusActive, start = budget.used, initial = budget.remaining;
    const decisions = [];
    const initialView = d.tacticalView();
    const initialEligible = new Set(initialView.players.filter(p => eligible(initialView, p)).map(p => p.id));
    const eventStart = d.events().length;
    const participation = (reason) => {
        const activated = new Set();
        for (const event of d.events().slice(eventStart)) {
            if (event.type === 'action-start' && typeof event.data.player === 'number' && initialEligible.has(event.data.player))
                activated.add(event.data.player);
        }
        return { eligible: initialEligible.size, activated: activated.size, rate: initialEligible.size ? activated.size / initialEligible.size : null, interrupted: reason === 'score' || reason === 'turnover' || reason === 'phase-change' };
    };
    const tactic = match?.tactic;
    const neutralMatch = match ? (({ tactic: _tactic, ...rest }) => rest)(match) : undefined;
    let prepared = false, opening = false;
    let receivedBy;
    let redistributionUsed = false;
    let followUp;
    let preferredBreach;
    let preferredReceiver, preferredCorridor;
    const result = (ended, reason) => ({ ended, reason, participation: participation(reason), used: budget.used - start, decisions, ...(tactic ? { strategyId: tactic.strategyId } : {}),
        ...(reason === 'budget-exhausted' ? { searchStop: budget.remaining === 0 ? 'global-exhausted' : 'search-truncated' } : reason === 'no-useful-action' ? { searchStop: 'no-useful-action' } : {}) });
    try {
        for (let i = 0; i < 32; i++) {
            if (d.scorer !== null)
                return result(true, 'score');
            if (d.closed || d.side !== side || d.bonusActive !== bonus)
                return result(true, 'phase-change');
            const view = d.tacticalView();
            if (view.blocked || view.activation)
                return result(false, 'blocked');
            if (d.turnover) {
                d.endTurn();
                return result(true, 'turnover');
            }
            // Conservative temporary bonus policy: decline optional activations.
            if (view.bonus) {
                d.endTurn();
                return result(true, 'bonus-deferred');
            }
            const budgetBefore = budget.remaining;
            const context = neutralMatch ? { ...view, match: neutralMatch, ...(tactic ? { v2Tactic: tactic } : {}) } : view;
            const situation = analyzeContext(context);
            const enemy = situation.possession === 'enemy';
            const searchAttempts = [];
            const exploitReception = receivedBy !== undefined && situation.possession === 'own' && situation.carrierId === receivedBy && view.players.some(p => p.id === receivedBy && eligible(context, p));
            receivedBy = undefined;
            const exploitOpening = opening || exploitReception;
            opening = false;
            const plannedBreach = preferredBreach;
            preferredBreach = undefined;
            const plannedReceiver = preferredReceiver, plannedCorridor = preferredCorridor;
            preferredReceiver = undefined;
            preferredCorridor = undefined;
            const cache = new DecisionPathCache();
            const search = (limit) => {
                const local = new SearchBudget(limit);
                const selected = enemy ? chooseDefense(context, local, !prepared) : chooseOffense(context, local, !prepared, cache, plannedBreach, plannedReceiver, plannedCorridor, exploitOpening, situation.possession === 'own' ? stalledTurns : 0, exploitReception, !redistributionUsed);
                for (let n = 0; n < local.used; n++)
                    budget.take();
                searchAttempts.push({ limit, used: local.used, outcome: selected.kind === 'end' ? selected.reason : 'action-found', ...(!enemy ? { cache: { misses: cache.misses, hits: cache.hits, savedExpansions: cache.savedExpansions } } : {}) });
                return selected;
            };
            const available = view.players.filter(p => eligible(context, p)).length;
            const ordinaryOffense = situation.possession === 'own' && situation.turnsRemaining !== 1 && !(situation.turnsRemaining === 2 && (situation.scoreMargin ?? 0) < 0);
            const urgent = situation.possession === 'loose' || situation.turnsRemaining === 1 ||
                (situation.turnsRemaining === 2 && (situation.scoreMargin ?? 0) < 0) ||
                (enemy && analyzeThreat(context)?.urgency === 'immediate') ||
                (situation.possession === 'own' && view.players.some(p => p.id === situation.carrierId && eligible(context, p) && p.cell !== null && Math.abs(coords(p.cell)[0] - view.attackX) <= p.player.profile.ma + 2)) ||
                followUp !== undefined || exploitOpening;
            const allocation = participationBudget(initial, budget.remaining, initialEligible.size, view.players.filter(p => initialEligible.has(p.id) && p.activated).length, available, urgent);
            const receptionReserve = !redistributionUsed && !exploitReception && situation.possession === 'own' && stalledTurns >= 2 ? Math.min(Math.floor(budget.remaining / 2), Math.max(16, Math.floor(initial / 4))) : 0;
            const limit = Math.min(Math.max(0, budget.remaining - receptionReserve), decisionAllowance(allocation.primary, Math.ceil(initial * (urgent ? 1 : 1 - COMPLEMENTARY_SHARE)), available, ordinaryOffense, exploitOpening ? 'receiver' : followUp));
            followUp = undefined;
            let decision = search(limit);
            const retry = Math.max(0, budget.remaining - Math.max(allocation.reserve, receptionReserve));
            if (decision.kind === 'end' && decision.reason === 'budget-exhausted' && retry > 0)
                decision = search(retry);
            if (decision.kind === 'end' && (decision.reason === 'budget-exhausted' || decision.reason === 'no-useful-action') && budget.remaining > 0 && available > 0) {
                const local = new SearchBudget(Math.min(budget.remaining, Math.max(9, available * 9)));
                const selected = urgent ? chooseReposition(context, local) ?? chooseAttritionBlock(context, local) : chooseAttritionBlock(context, local) ?? chooseAttritionSupport(context, local) ?? chooseReposition(context, local);
                for (let n = 0; n < local.used; n++)
                    budget.take();
                searchAttempts.push({ limit: local.limit, used: local.used, outcome: selected ? 'action-found' : budget.remaining === 0 || local.remaining === 0 ? 'budget-exhausted' : 'no-useful-action' });
                if (selected)
                    decision = selected;
                else
                    decision = { kind: 'end', reason: budget.remaining === 0 || local.remaining === 0 ? 'budget-exhausted' : 'no-useful-action' };
            }
            const budgetAfter = budget.remaining;
            if (decision.kind === 'end') {
                decisions.push({ decision, budgetBefore, budgetAfter, searchAttempts, execution: null });
                if (decision.reason === 'blocked' || decision.reason === 'unsupported-context')
                    return result(false, decision.reason);
                d.endTurn();
                return result(true, decision.reason);
            }
            decisions.push({ decision, budgetBefore, budgetAfter, searchAttempts, execution: null });
            if (decision.kind === 'move' && (decision.intention === 'PROTECT_BALL' || decision.intention === 'CLEAR_CORRIDOR' || decision.intention === 'PREPARE_RECEIVER' || decision.intention === 'SUPPORT_BLOCK' || decision.intention === 'PREPARE_BREACH'))
                prepared = true;
            if ((decision.kind === 'pass' || decision.kind === 'handoff') && decision.projectedGain !== undefined)
                redistributionUsed = true;
            const execution = decision.kind === 'block' ? executeDefensiveBlock(d, decision, match) : decision.kind === 'pass' || decision.kind === 'handoff' ? executeTransfer(d, decision, match) : executeOffensiveMove(d, decision, match);
            decisions[decisions.length - 1] = { decision, budgetBefore, budgetAfter, searchAttempts, execution };
            if (execution.reason === 'completed' && decision.kind === 'move' && decision.intention === 'PREPARE_BREACH') {
                followUp = 'breach';
                if ('breachTarget' in decision && decision.breachTarget !== undefined && decision.supportFor !== undefined)
                    preferredBreach = { attacker: decision.supportFor, target: decision.breachTarget };
            }
            if (execution.reason === 'completed' && (decision.kind === 'pass' || decision.kind === 'handoff') && decision.projectedGain !== undefined)
                receivedBy = decision.target;
            if (execution.reason === 'completed' && decision.intention === 'OPEN_BREACH')
                opening = true;
            if (execution.reason === 'completed' && decision.kind === 'move') {
                if (decision.intention === 'PREPARE_RECEIVER') {
                    followUp = 'receiver';
                    preferredReceiver = decision.path.player;
                }
                if (decision.intention === 'CLEAR_CORRIDOR' && 'supportFor' in decision) {
                    preferredCorridor = decision.supportFor;
                    opening = true;
                }
            }
            if (execution.reason === 'score' || execution.reason === 'phase-change')
                return result(true, execution.reason);
            if (execution.reason === 'blocked')
                return result(false, 'blocked');
            if (execution.reason === 'turnover') {
                if (d.tacticalView().blocked || d.activation)
                    return result(false, 'blocked');
                d.endTurn();
                return result(true, 'turnover');
            }
            // Replan only when an activation was actually consumed and the engine is ready.
            const after = d.tacticalView();
            if (after.blocked || after.activation)
                return result(false, 'blocked');
            const actorId = 'path' in decision ? decision.path.player : decision.player;
            const consumed = view.players.some(p => p.id === actorId && !p.activated) && after.players.some(p => p.id === actorId && p.activated);
            if (execution.reason === 'invalidated' && !consumed) {
                // No progress: retain diagnostic failure instead of retrying the same plan.
                return result(false, 'invalidated');
            }
            if (!consumed)
                return result(false, 'invalidated');
        }
        return result(false, 'safety-limit');
    }
    catch (e) {
        return { ...result(false, 'exception'), error: e instanceof Error ? e.message : String(e) };
    }
}
// Compatibility with the initial experimental entry point.
export const playOffensiveTurn = playTurnV2;
// Explicit opt-in; historical playTurnV2 remains unchanged.
export { experimentalDecision, experimentalStep } from './experimental-controller.js';
export { playExperimentalTurn } from './experimental-turn.js';
