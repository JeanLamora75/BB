import { combatContext } from './combat-context.js';
import { binaryRetryValue, compareRetries } from './combat-retry.js';
export function foulDistribution(armor, offensive, defensive) {
    if (![armor, offensive, defensive].every(n => Number.isSafeInteger(n) && n >= 0))
        throw new RangeError('Invalid foul parameters');
    const counts = new Map();
    const add = (injury, detected, count) => {
        const key = injury + ':' + detected, old = counts.get(key);
        counts.set(key, { injury, detected, count: (old?.count ?? 0) + count });
    };
    for (let x = 1; x <= 6; x++)
        for (let y = 1; y <= 6; y++) {
            if (x + y + offensive - defensive <= armor) {
                add('unchanged', x === y, 36);
                continue;
            }
            for (let i = 1; i <= 6; i++)
                for (let j = 1; j <= 6; j++)
                    add(i + j <= 7 ? 'stunned' : i + j <= 9 ? 'ko' : 'injured', x === y || i === j, 1);
        }
    const outcomes = Object.freeze([...counts.values()].map(({ injury, detected, count }) => Object.freeze({ injury, detected, probability: count / 1296 })));
    const mass = (f) => outcomes.reduce((s, o) => s + (f(o) ? o.probability : 0), 0);
    return Object.freeze({ outcomes, armorBreak: mass(o => o.injury !== 'unchanged'), removal: mass(o => o.injury === 'ko' || o.injury === 'injured'), detection: mass(o => o.detected), removalAndDetection: mass(o => o.detected && (o.injury === 'ko' || o.injury === 'injured')) });
}
export function foulConsequences(view, action) {
    const distribution = foulDistribution(action.armor, action.offensive.length, action.defensive.length);
    const context = combatContext(view);
    return Object.freeze({ context, distribution, approachSuccess: action.path.success, conditional: true, actorCarriesBall: action.path.hasBall, bribes: action.bribes,
        policies: Object.freeze([{ useBribe: false, ejection: distribution.detection, expectedBribes: 0 }, ...(action.bribes !== null && action.bribes > 0 ? [{ useBribe: true, ejection: distribution.detection / 6, expectedBribes: distribution.detection }] : [])].map(p => Object.freeze(p))) });
}
export function bribeContext(d, match) {
    const id = d.foulPending, v = d.tacticalView(), actor = id === null ? undefined : v.players.find(p => p.id === id);
    return Object.freeze({ context: combatContext({ ...v, ...(match === undefined ? {} : { match }) }, { rerolls: d.rerolls, bribes: d.bribes }), actor: id, available: !!actor && d.bribes[actor.side] > 0, stock: actor ? d.bribes[actor.side] : null, success: 5 / 6, carrier: !!actor && v.ball.kind === 'held' && v.ball.player === actor.id });
}
export function compareBribe(available, ejected, saved, cost) {
    const result = compareRetries(available ? ['decline', 'team'] : ['decline'], [{ choice: 'decline', value: ejected, teamCost: null }, ...(available ? [{ choice: 'team', value: ejected && saved ? binaryRetryValue(5 / 6, saved, ejected) : null, teamCost: cost }] : [])]);
    return Object.freeze({ useBribe: result.choice === null ? null : result.choice === 'team', status: result.status, complete: result.complete, values: Object.freeze(result.entries.map(e => Object.freeze({ useBribe: e.choice === 'team', interval: e.interval }))) });
}
