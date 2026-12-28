export function reserveDecision(parent, limits) {
    const scope = parent.child({ cacheEntries: parent.remaining('cacheEntries'), candidates: parent.remaining('candidates'), checks: parent.remaining('checks'), paths: limits.regeneration.pathExpansions + limits.evaluation.pathExpansions, states: limits.regeneration.states + limits.evaluation.states, nodes: limits.tree.nodes, replays: limits.tree.replays, draws: limits.tree.draws ?? Math.min(Number.MAX_SAFE_INTEGER, limits.tree.replays * limits.tree.perAction.drawsPerReplay) });
    const paths = Math.min(limits.regeneration.pathExpansions, Math.ceil(scope.remaining('paths') / 2));
    const states = Math.min(limits.regeneration.states, Math.ceil(scope.remaining('states') / 2));
    const bounded = { ...limits, regeneration: { ...limits.regeneration, ledger: scope, pathExpansions: paths, states }, evaluation: { ...limits.evaluation, pathExpansions: Math.min(limits.evaluation.pathExpansions, scope.remaining('paths') - paths), states: Math.min(limits.evaluation.states, scope.remaining('states') - states) }, tree: { ...limits.tree, nodes: scope.remaining('nodes'), replays: scope.remaining('replays'), draws: scope.remaining('draws') } };
    return { scope, limits: bounded };
}
export function chargeDecision(scope, detail) {
    const t = detail.tree, e = detail.evaluation.usage;
    if (!scope.takeAll({ paths: t.regeneration.pathExpansions + e.pathExpansions, states: t.regeneration.states + e.states, nodes: t.usage.expandedNodes, replays: t.usage.replays, draws: t.usage.draws }))
        throw new Error('Decision exceeded reserved allowance');
}
// Failed decisions cannot refund work whose counters were never returned.
export function forfeitUnreportedDecision(scope) {
    for (const k of ['paths', 'states', 'nodes', 'replays', 'draws'])
        scope.take(k, scope.remaining(k));
}
