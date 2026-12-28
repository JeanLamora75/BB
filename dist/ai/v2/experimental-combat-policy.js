// Provisional heuristic units, not calibrated expected touchdowns.
export const RESOURCE_COSTS = Object.freeze({ reroll: 0.35, bribe: 0.35, attrition: 0.4 });
export function blockRetryWorthwhile(current, expected, lastTurn, stock) {
    const cost = 4 * (lastTurn ? 0.5 : 1) * (stock === 1 ? 1.5 : 1);
    return expected - current > cost;
}
// The die chooser and the attacker controlling the push are distinct.
export function chooseBlockAlternative(choices, score, attackerChooses) {
    const bestByFace = new Map();
    for (const c of choices) {
        const previous = bestByFace.get(c.index);
        if (!previous || score(c) > score(previous) || score(c) === score(previous) && !c.follow && previous.follow)
            bestByFace.set(c.index, c);
    }
    return [...bestByFace.values()].sort((a, b) => (attackerChooses ? 1 : -1) * (score(b) - score(a)) || a.index - b.index)[0];
}
export const experimentalCombatPolicy = Object.freeze({
    retry: c => {
        if (c.failed !== true)
            return 'decline';
        if (c.options.includes('skill'))
            return 'skill';
        if (!c.options.includes('team'))
            return 'decline';
        const critical = c.objectives.some(o => o === 'score' || o === 'recover' || o === 'attack-carrier' || o === 'transfer');
        const benefit = critical ? 1 : c.objectives.includes('protect-carrier') ? 0.65 : RESOURCE_COSTS.attrition;
        const cost = RESOURCE_COSTS.reroll * (c.context.lastTurn ? 0.5 : 1) * (c.context.resources.rerollStock === 1 ? 1.5 : 1);
        return (c.successOnRetry ?? 0) * benefit > cost ? 'team' : 'decline';
    },
    block: c => {
        const distribution = c.retry.block;
        if (!distribution || !c.choices.length)
            return null;
        const critical = c.retry.objectives.includes('attack-carrier');
        const score = (choice) => {
            const outcome = distribution.outcomes[c.faces[choice.index]];
            if (!outcome)
                return -100;
            return (outcome.turnover ? -20 : 0) + (outcome.defenderDown ? (critical ? 12 : 5) : 0) + (outcome.push ? 1 + (choice.geometryValue ?? 0) : 0);
        };
        const attacker = distribution.attackerChooses;
        const best = chooseBlockAlternative(c.choices, score, attacker);
        // Never infer that a truncated set contains the opponent's worst legal choice.
        if (c.truncated)
            return null;
        if (attacker && score(best) < 0 && c.retry.options.includes('team')) {
            const expected = distribution.rolls.reduce((sum, roll) => {
                const values = roll.faces.map(f => {
                    const o = distribution.outcomes[f];
                    return (o.turnover ? -20 : 0) + (o.defenderDown ? (critical ? 12 : 5) : 0) + (o.push ? 1 : 0);
                });
                return sum + roll.probability * Math.max(...values);
            }, 0);
            if (blockRetryWorthwhile(score(best), expected, c.retry.context.lastTurn === true, c.retry.context.resources.rerollStock ?? null))
                return 'reroll';
        }
        return best;
    },
    bribe: c => c.available && c.success * (c.carrier ? 1 : RESOURCE_COSTS.attrition) > RESOURCE_COSTS.bribe * (c.context.lastTurn ? 0.5 : 1),
    continuation: c => {
        const rank = (roles) => roles.includes('touchdown') ? 4 : roles.includes('recover') ? 3 : roles.includes('progress') ? 2 : roles.includes('escape-pressure') ? 2 : roles.includes('protect-carrier') ? 1 : 0;
        const choices = c.paths.filter(p => rank(p.roles) > 0 && p.path.success >= 0.9);
        return [...choices].sort((a, b) => rank(b.roles) - rank(a.roles) || b.path.success - a.path.success || a.additionalCost - b.additionalCost || a.path.destination - b.path.destination)[0]?.path ?? null;
    },
    pushBudget: 256, pathBudget: 64
});
