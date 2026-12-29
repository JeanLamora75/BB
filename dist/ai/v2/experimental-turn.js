import { coords } from '../../index.js';
import { eligible } from '../paths.js';
import { activationAllowance, sportingUrgency } from './activation-budget.js';
import { IndividualBudgetPool } from './individual-budget.js';
import { ComputationBudget } from './computation-budget.js';
import { experimentalStep } from './experimental-controller.js';
import { macroContext } from './macro-actions.js';
import { conditionMet, recordCollectiveTask, refreshCollectivePlan } from './collective-plan.js';
import { matchesTask, startTurnObservation, observeActivation, participation } from './collective-revision.js';
import { offensiveContext, observeOffense } from './offensive-context.js';
function addPolicyCounts(total, counts) {
    for (const key of Object.keys(counts))
        total[key] = (total[key] ?? 0) + (counts[key] ?? 0);
}
function observedSuccess(view, action, plan, task) {
    if (action.kind === 'end-turn')
        return false;
    const actor = view.players.find(p => p.id === action.player), ball = view.ball;
    if (action.kind === 'move')
        return actor?.cell === action.path.destination && actor.status === 'standing' && (!action.path.hasBall || ball.kind === 'held' && ball.player === action.player);
    if (action.kind === 'pass' || action.kind === 'handoff')
        return ball.kind === 'held' && ball.player === action.target;
    const dependents = plan.plan.tasks.filter(t => t.dependsOn.includes(task));
    return dependents.length > 0 && dependents.every(t => t.conditions.every(c => conditionMet(view, c)));
}
export function retainActivePlans(plans, after) {
    const ball = after.ball;
    const own = ball.kind === 'held' && after.players.some(p => p.id === ball.player && p.side === after.side);
    return plans.filter(p => p.plan.objective === 'prevent-score' ? !own : p.plan.objective === 'recover' ? !own : own).map(p => refreshCollectivePlan(p, after)).filter(p => p.state === 'active');
}
function updatePlans(step, after) {
    const action = step.action, detail = step.detail;
    if (!action || action.kind === 'end-turn')
        return [];
    const retained = () => retainActivePlans(step.state.plans.map(p => {
        const task = p.plan.tasks.find(t => p.tasks.some(s => s.id === t.id && s.state === 'ready') && matchesTask(t, action));
        return task ? recordCollectiveTask(p, task.id, action, step.execution?.reason === 'completed' && observedSuccess(after, action, p, task.id)) : p;
    }), after);
    if (!detail || !('tree' in detail) || !detail.tree)
        return retained();
    const links = detail.tree.rootLinks(action);
    // Commit only one alternative, not every mutually exclusive plan.
    const link = links[0];
    if (!link)
        return retained();
    const success = step.execution?.reason === 'completed' && observedSuccess(after, action, link.plan, link.task);
    const recorded = recordCollectiveTask(link.plan, link.task, action, success);
    const revised = refreshCollectivePlan(recorded, after);
    return retainActivePlans(revised.state === 'active' ? [revised] : [], after);
}
export function playExperimentalTurn(d, context, initial, limits, maxActions = 32) {
    if (!Number.isSafeInteger(maxActions) || maxActions < 1)
        throw new RangeError('Invalid turn action limit');
    if (!limits.budget)
        throw new Error('Experimental turn requires shared budget');
    const match = context(), side = d.side, turn = match.turns[side], half = match.half;
    const ledger = new ComputationBudget(limits.budget);
    let state = initial, actions = 0, reason = 'action-limit', combatBudgetRefusals = 0;
    const projectionEvents = {}, executionEvents = {};
    const first = { ...d.tacticalView(), match };
    const wallets = new IndividualBudgetPool(ledger, first.players.filter(p => eligible(first, p)).map(p => p.id), limits.budget, limits.individualBudgetPercent ?? 60);
    let observation = macroContext(first) === 'normal' ? startTurnObservation(first) : null;
    const sameTurn = (m) => d.side === side && m.half === half && m.turns[side] === turn;
    try {
        while (actions < maxActions) {
            const current = context(), before = { ...d.tacticalView(), match: current };
            if (!sameTurn(current)) {
                reason = 'turn-changed';
                break;
            }
            const phase = macroContext(before);
            if (phase !== 'normal' && phase !== 'turnover') {
                reason = phase;
                break;
            }
            const ids = before.players.filter(p => eligible(before, p)).map(p => p.id);
            wallets.retain(ids);
            const eligibleActors = ids.length;
            const urgent = phase === 'normal' && actions === 0 && (sportingUrgency(before) || current.turnsPerHalf !== undefined && current.turns[side] >= current.turnsPerHalf);
            const allowance = activationAllowance(ledger, eligibleActors, urgent);
            const scope = ledger.child(allowance);
            let step = (() => { try {
                return experimentalStep(d, current, state, limits, scope, wallets);
            }
            finally {
                scope.close();
            } })();
            // A rolling activation share is not a hard turn limit. Retry once with the
            // remaining turn balance for direct movement only if nothing executed.
            if (step.status === 'defer' && !step.action && !step.execution && ledger.remaining('states') > 0) {
                if ('projectionEvents' in step && step.projectionEvents)
                    addPolicyCounts(projectionEvents, step.projectionEvents);
                if (step.detail && 'diagnostics' in step.detail)
                    combatBudgetRefusals += step.detail.diagnostics?.tree.combatBudgetRefusals ?? 0;
                const retry = ledger.child({ states: 1, cacheEntries: ledger.remaining('cacheEntries'), paths: ledger.remaining('paths'), checks: ledger.remaining('checks'), candidates: ledger.remaining('candidates') });
                try {
                    step = experimentalStep(d, current, step.state, limits, retry, wallets);
                }
                finally {
                    retry.close();
                }
            }
            if ('projectionEvents' in step && step.projectionEvents)
                addPolicyCounts(projectionEvents, step.projectionEvents);
            if ('executionEvents' in step && step.executionEvents)
                addPolicyCounts(executionEvents, step.executionEvents);
            if (step.detail && 'diagnostics' in step.detail)
                combatBudgetRefusals += step.detail.diagnostics?.tree.combatBudgetRefusals ?? 0;
            state = step.state;
            if (!step.action || !step.execution) {
                reason = step.status;
                break;
            }
            actions++;
            const next = context(), after = { ...d.tacticalView(), match: next };
            const action = step.action;
            if (action.kind !== 'end-turn' && observation) {
                // Count actual activation even on the final turnover/score, before marking interruption.
                const actor = after.players.find(p => p.id === action.player);
                const useful = step.execution.reason === 'completed' && (action.kind !== 'move' || action.outcomes.length > 0 || !!action.destination?.support?.roles.length || !!action.destination?.defense?.roles.length || action.path.hasBall && Math.abs(coords(action.path.destination)[0] - before.attackX) < Math.abs(coords(before.players.find(p => p.id === action.player).cell)[0] - before.attackX));
                if (actor?.activated && observation.eligibleActors.includes(actor.id) && !observation.activatedActors.includes(actor.id)) {
                    observation = Object.freeze({ ...observation, activatedActors: Object.freeze([...observation.activatedActors, actor.id]), usefulActors: Object.freeze(useful ? [...observation.usefulActors, actor.id] : [...observation.usefulActors]) });
                }
                // Existing observation helper handles normal progress; terminal participation retained above.
                const prior = observation;
                if (actor?.activated && sameTurn(next) && !after.turnover && !after.closed && after.scorer === null) {
                    observation = observeActivation({ ...prior, activatedActors: prior.activatedActors.filter(id => id !== actor.id), usefulActors: prior.usefulActors.filter(id => id !== actor.id) }, after, actor.id, useful);
                }
                else if (!sameTurn(next) || after.turnover || after.closed || after.scorer !== null)
                    observation = Object.freeze({ ...prior, interrupted: true });
            }
            const settled = sameTurn(next) && macroContext(after) === 'normal';
            let memory = settled ? observeOffense(state.memory, offensiveContext(after, state.driveId).observation) : state.memory;
            if (memory && settled && action.kind !== 'end-turn' && step.execution.reason === 'completed') {
                const detail = step.detail;
                const link = detail && 'tree' in detail && detail.tree ? detail.tree.rootLinks(action)[0] : undefined;
                const objective = link?.plan.plan.objective;
                const intent = objective === 'protect' || objective === 'open-lane' || objective === 'transfer' ? objective : action.kind === 'pass' || action.kind === 'handoff' ? 'transfer' : action.path.hasBall && (action.destination?.candidate.progress ?? 0) > 0 ? 'advance' : undefined;
                if (intent)
                    memory = Object.freeze({ ...memory, intent, intentTurn: next.turns[side] });
            }
            state = Object.freeze({ ...state, plans: settled ? updatePlans(step, after) : [], memory });
            if (action.kind === 'end-turn' || !sameTurn(next) || after.closed || after.scorer !== null) {
                reason = step.execution.reason;
                break;
            }
            if (step.execution.reason === 'blocked' || step.execution.reason === 'invalidated' && !after.players.some(p => p.id === action.player && p.activated)) {
                reason = step.execution.reason;
                break;
            }
            if (!after.turnover && macroContext(after) !== 'normal') {
                reason = macroContext(after);
                break;
            }
        }
    }
    finally {
        wallets.close();
        ledger.close();
    }
    return Object.freeze({ state, actions, reason, combatBudgetRefusals, projectionEvents: Object.freeze(projectionEvents), executionEvents: Object.freeze(executionEvents), participation: observation ? participation(observation) : null, budget: ledger.snapshot(), remainingEligible: d.tacticalView().players.filter(p => eligible(d.tacticalView(), p)).length });
}
