import { coords } from '../../index.js';
// Only offensive instructions apply to offensive preferences. A defensive
// formation recovering the ball retains the neutral offensive policy.
export function offensivePreferences(v) {
    const t = v.v2Tactic;
    if (!t?.strategyId.startsWith('off_'))
        return null;
    return t;
}
export function offensiveLanePreference(v, at) {
    const t = offensivePreferences(v);
    if (!t)
        return 0;
    const y = coords(at)[1], lateral = v.attackX === 25 ? y : 14 - y;
    const width = t.parameters.width / 100;
    if (t.preferredFlank === 'left')
        return (7 - lateral) / 7 * width;
    if (t.preferredFlank === 'right')
        return (lateral - 7) / 7 * width;
    if (t.strategyId === 'off_axial')
        return -Math.abs(lateral - 7) / 7 * (1 - width);
    if (t.strategyId === 'off_spread')
        return Math.abs(lateral - 7) / 7 * width;
    return 0;
}
export function offensivePositionPreference(v, at, exposure) {
    const t = offensivePreferences(v);
    if (!t)
        return 0;
    return offensiveLanePreference(v, at) - exposure * t.parameters.protection / 100;
}
export function offensivePassPreference(v) {
    const passing = offensivePreferences(v)?.parameters.passing;
    return passing == null ? 1 : 0.5 + passing / 100;
}
