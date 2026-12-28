import { compareAnticipationStrategies } from './anticipation-policy.js';
const clamp = (n) => Math.max(0, Math.min(1, n));
// Coverage is the probability of reaching a valued leaf, not success probability.
// At a decision, report the range across explored continuation policies.
function coverage(n, e) {
    if (n.kind === 'leaf') {
        const valued = e.reason === 'terminal-score' || e.reason === 'heuristic-horizon';
        return { lower: valued ? 1 : 0, upper: valued ? 1 : 0 };
    }
    if (!n.alternatives.length)
        return { lower: 0, upper: 0 };
    const ranges = n.alternatives.map((a, i) => chanceCoverage(a, e.alternatives[i]));
    return { lower: n.omittedActions || n.generationIncomplete ? 0 : Math.min(...ranges.map(r => r.lower)), upper: Math.max(...ranges.map(r => r.upper)) };
}
function chanceCoverage(a, e) {
    let lower = 0, upper = 0;
    for (let i = 0; i < a.branches.length; i++) {
        const b = a.branches[i], r = coverage(b.node, e.branches[i]);
        lower += b.probability * r.lower;
        upper += b.probability * r.upper;
    }
    return { lower: clamp(lower), upper: clamp(upper) };
}
export function anticipationDiagnostics(root, evaluation, bounds) {
    const comparison = compareAnticipationStrategies(evaluation, bounds);
    let decisions = 0, chances = 0, leaves = 0, omittedActions = 0, incompleteGenerations = 0, maxDepth = 0, combatBudgetRefusals = 0;
    const leafReasons = {};
    function walk(n) {
        maxDepth = Math.max(maxDepth, n.depth);
        if (n.kind === 'leaf') {
            leaves++;
            leafReasons[n.reason] = (leafReasons[n.reason] ?? 0) + 1;
            return;
        }
        decisions++;
        if (n.generationIncomplete)
            incompleteGenerations++;
        omittedActions += n.omittedActions;
        for (const a of n.alternatives) {
            chances++;
            if (a.admission === 'combat-budget-refused')
                combatBudgetRefusals++;
            for (const b of a.branches)
                walk(b.node);
        }
    }
    walk(root);
    const strategies = root.kind === 'decision' ? root.alternatives.map((a, i) => {
        const e = evaluation.alternatives[i];
        return Object.freeze({ ...comparison.alternatives[i], admission: a.admission ?? 'admitted', coverage: Object.freeze(chanceCoverage(a, e)), rootOmittedProbability: e.omittedProbability,
            frontierOmittedProbability: a.frontierOmittedMass / a.mass, drawOmittedProbability: a.drawOmittedMass / a.mass, pendingProbability: a.pendingMass / a.mass });
    }) : [];
    return Object.freeze({ comparison, strategies: Object.freeze(strategies), tree: Object.freeze({ decisions, chances, leaves, omittedActions, incompleteGenerations, maxDepth, combatBudgetRefusals, leafReasons: Object.freeze(leafReasons) }) });
}
