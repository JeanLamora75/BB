import { SearchBudget } from '../paths.js';
import { projectMatchAction } from './match-projection.js';
import { TacticalSnapshotSession } from './tactical-snapshot.js';
import { evaluateSportingState } from './sporting-evaluation.js';
import { compareConsequences } from './action-evaluation.js';
// Exact serialized evaluator inputs only; no approximate positional merging.
export function successorKey(o) {
    return JSON.stringify([o.view, o.bribes, o.rerolls, o.matchTerminal, o.scoreIncludesDriveTouchdown]);
}
export function evaluateProjectedActions(source, actions, match, limits) {
    for (const n of [limits.replays, limits.states, limits.pathExpansions, limits.perStatePaths, limits.perAction.replays, limits.perAction.drawsPerReplay, limits.perAction.frontier])
        if (!Number.isSafeInteger(n) || n < 0)
            throw new RangeError('Invalid evaluation limit');
    const reference = source.tacticalView().side;
    let replays = 0, states = 0, paths = 0, hits = 0, merged = 0;
    const cache = new Map();
    function value(view, bribes, terminal = false, includes = true) {
        const budget = new SearchBudget(Math.min(limits.perStatePaths, limits.pathExpansions - paths));
        const ball = view.ball;
        const anchor = ball.kind === 'held' ? view.players.find(p => p.id === ball.player)?.cell ?? null : ball.kind === 'loose' ? ball.cell : null;
        const snapshot = terminal || view.closed || view.scorer !== null ? null : new TacticalSnapshotSession(view, budget).snapshot(anchor);
        paths += budget.used;
        return evaluateSportingState(view, snapshot, { reference, bribes, matchTerminal: terminal, scoreIncludesDriveTouchdown: includes });
    }
    const baseline = value({ ...source.tacticalView(), match }, source.bribes);
    const inputs = [];
    const diagnostics = [];
    // Reserve the end-turn comparison before allocating the remaining replay budget.
    const ordered = [...actions].sort((a, b) => Number(b.kind === 'end-turn') - Number(a.kind === 'end-turn'));
    for (let i = 0; i < ordered.length; i++) {
        const action = ordered[i];
        const allowance = Math.min(limits.perAction.replays, Math.ceil((limits.replays - replays) / (ordered.length - i)));
        if (allowance === 0) {
            inputs.push({ action, outcomes: [] });
            diagnostics.push({ action, replays: 0, completedMass: 0, omittedMass: 1, uniqueStates: 0 });
            continue;
        }
        const projection = projectMatchAction(source, action, { ...limits.perAction, replays: allowance }, match);
        replays += projection.replays;
        const groups = new Map();
        let unresolved = 0;
        for (const o of projection.outcomes) {
            if (!o.result.settled) {
                unresolved += o.probability;
                continue;
            }
            const key = successorKey(o.result), prior = groups.get(key);
            if (prior) {
                prior.probability += o.probability;
                merged++;
            }
            else
                groups.set(key, { result: o.result, probability: o.probability });
        }
        const outcomes = [];
        if (unresolved > 0)
            outcomes.push({ probability: unresolved, evaluation: null });
        for (const [key, g] of [...groups].sort((a, b) => b[1].probability - a[1].probability)) {
            let evaluation = cache.get(key);
            if (evaluation)
                hits++;
            else if (states < limits.states) {
                const o = g.result;
                evaluation = value(o.view, [o.bribes[0], o.bribes[1]], o.matchTerminal, o.scoreIncludesDriveTouchdown);
                cache.set(key, evaluation);
                states++;
            }
            outcomes.push({ probability: g.probability, evaluation: evaluation ?? null });
        }
        inputs.push({ action, outcomes });
        diagnostics.push({ action, replays: projection.replays, completedMass: projection.completedMass, omittedMass: projection.omittedMass, uniqueStates: groups.size });
    }
    return Object.freeze({ baseline, comparison: compareConsequences(baseline, inputs), diagnostics: Object.freeze(diagnostics), usage: Object.freeze({ replays, states, pathExpansions: paths, cacheHits: hits, mergedOutcomes: merged }) });
}
