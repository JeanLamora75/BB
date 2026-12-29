export const EXPERIMENTAL_PRESET = 'v2x-38.9.10';
export function experimentalLimits(paths) {
    if (!Number.isSafeInteger(paths) || paths < 1)
        throw new RangeError('Invalid experimental budget');
    const regeneration = { orientMissions: true, pathExpansions: Math.floor(paths / 4), perStatePaths: 128, states: 8, destinations: 32, macros: 48, collective: { plans: 16, entries: 32, combat: 32, pairs: 256, coordinated: 16 } };
    const tree = { depth: 2, nodes: 32, replays: 64, perAction: { replays: 8, drawsPerReplay: 16, frontier: 32 }, width: 4, continuations: 4, adaptive: true, minContinuationProbability: 0.05 };
    const evaluation = { states: 8, pathExpansions: Math.floor(paths / 4), perStatePaths: 128 };
    const common = { tree, regeneration, evaluation, normalWidth: 4, enrichmentStates: 8 };
    return { budget: { paths, candidates: 256, checks: 4096, replays: 256, draws: 4096, nodes: 128, states: 32, cacheEntries: 32 }, fallback: { paths: Math.min(128, Math.ceil(paths / 8)), states: 1, candidates: 64, checks: 256 }, offense: { ...common, protectionChecks: 256, protectionPlans: 16, opening: 16, flanks: 16, transfers: 16, receiverPlans: 16 }, defense: { ...common, pressureChecks: 256, pressureIntents: 16, screens: 16, receivers: 16, recoveryChecks: 256, recoveryIntents: 16, coordinationPairs: 64, coordinationPlans: 16 } };
}
