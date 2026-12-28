import { fallback, FALLBACK_CONFIG } from './fallback.js';
import { coords, neighbors, SKILLS } from '../index.js';
import { blockOutcome } from '../match/block.js';
import { planPush } from '../match/push.js';
import { AI_CONFIG, SearchBudget, eligible, findPaths } from './paths.js';
import { offensiveUrgency, skillChance, carrierSafety, offensiveLaneGain, OFFENSE_EXPERIMENT } from './offense.js';
import { chooseRetry } from './rerolls.js';
import { expectedBlock, faceValue, carrierLaneValue } from './block-evaluation.js';
import { evaluatePath, WEIGHTS, contextualTurnoverCost } from './evaluation.js';
import { catchThreshold } from '../match/ball.js';
import { historicalPassRange, passThreshold, interceptionCandidates, interceptionThreshold, HISTORICAL_PASS_CHART } from '../match/pass.js';
import { movementCheck, agilitySuccess } from '../match/rules.js';
import { zones } from './paths.js';
import { tacticalCoefficient } from './tactics.js';
const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
// Geometric upper bound only: occupancy and dice are checked by findPaths.
export function immediateScoringCarrier(v) {
    if (!v.match?.tactic || v.bonus || v.blocked || v.turnover || v.activation || v.ball.kind !== 'held')
        return null;
    const id = v.ball.player;
    const p = v.players.find(q => q.id === id);
    if (!p || p.side !== v.side || p.cell === null || !eligible(v, p))
        return null;
    const profile = p.player.profile;
    const remaining = profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2) - (p.status === 'prone' ? 3 : 0);
    const distance = Math.abs(coords(p.cell)[0] - v.attackX);
    return distance > 0 && distance <= remaining ? id : null;
}
export function candidates(v, budget, coordination) {
    if (v.blocked || v.turnover || v.activation)
        return [{ kind: 'end', value: 0 }];
    const ball = v.ball, held = ball.kind === 'held' ? v.players.find(p => p.id === ball.player) : undefined;
    const focus = ball.kind === 'loose' || ball.kind === 'airborne' ? ball.cell : held?.cell ?? null;
    const units = v.players.filter(p => eligible(v, p)).sort((a, b) => Number(b.id === held?.id) - Number(a.id === held?.id) || (focus === null ? 0 : distance(a.cell, focus) - distance(b.cell, focus)) || a.id - b.id);
    // Rank plausible carrier blitzers without expanding additional paths.
    const defensiveBlitz = Boolean(v.match?.tactic?.strategyId.startsWith('def_') && !v.bonus && !v.used.includes('blitz') && held && held.side !== v.side && held.status === 'standing' && held.cell !== null);
    const blitzRanks = new Map();
    if (defensiveBlitz && held && held.cell !== null) {
        for (const p of units) {
            const profile = p.player.profile;
            const cost = Math.max(0, distance(p.cell, held.cell) - 1) + 1 + (p.status === 'prone' ? 3 : 0);
            const limit = profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
            if (cost > limit)
                continue;
            const knockdown = blockOutcome(1, profile.skills, held.player.profile.skills);
            blitzRanks.set(p.id, 3 * (profile.st - held.player.profile.st) + 2 * Number(!knockdown.attackerDown) + Number(profile.skills.includes(SKILLS.Dodge)) - cost - 2 * Math.max(0, cost - profile.ma));
        }
        units.sort((a, b) => (blitzRanks.get(b.id) ?? -Infinity) - (blitzRanks.get(a.id) ?? -Infinity) || distance(a.cell, held.cell) - distance(b.cell, held.cell) || a.id - b.id);
    }
    // Explore promising receiver preparation early, after the carrier, within the same budget.
    if (v.match?.tactic?.strategyId.startsWith('off_') && !v.bonus && held && held.side === v.side && held.cell !== null && held.status === 'standing' && eligible(v, held) && !v.used.includes('pass')) {
        const receiverRanks = new Map();
        for (const p of units) {
            if (p.id === held.id || p.cell === null || p.status !== 'standing')
                continue;
            const [x] = coords(p.cell), [cx] = coords(held.cell);
            const advance = Math.abs(cx - v.attackX) - Math.abs(x - v.attackX);
            if (advance <= 0)
                continue;
            receiverRanks.set(p.id, Math.min(advance, 8) + 3 * Number(p.player.profile.skills.includes(SKILLS.Catch)) + p.player.profile.ag - 2 * zones(v, v.side === 0 ? 1 : 0, p.cell));
        }
        units.sort((a, b) => Number(b.id === held.id) - Number(a.id === held.id) || (receiverRanks.get(b.id) ?? -Infinity) - (receiverRanks.get(a.id) ?? -Infinity) || distance(a.cell, held.cell) - distance(b.cell, held.cell) || a.id - b.id);
    }
    const priorityBlitzer = defensiveBlitz && units.length && blitzRanks.has(units[0].id) ? units[0].id : undefined;
    // Rank plausible pickups before spending the existing path-search budget.
    const recoveryRanks = new Map();
    if (v.match?.tactic && !v.bonus && ball.kind === 'loose') {
        const target = ball.cell, opponent = v.side === 0 ? 1 : 0;
        for (const p of units) {
            const profile = p.player.profile;
            const cost = distance(p.cell, target) + (p.status === 'prone' ? 3 : 0);
            const limit = profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
            if (cost > limit)
                continue;
            let required = 2;
            while (required < 6 && !agilitySuccess(profile.ag, required, 1 - zones(v, opponent, target) - (v.weather === 'rain' ? 1 : 0)))
                required++;
            const pickup = (7 - required) / 6;
            const reliable = profile.skills.includes(SKILLS.SureHands) ? 1 - (1 - pickup) ** 2 : pickup;
            // Estimate recovery reliability before allocating the bounded path-search budget.
            const extra = Math.max(0, cost - profile.ma);
            const sprintChance = v.weather === 'blizzard' ? 4 / 6 : 5 / 6;
            recoveryRanks.set(p.id, 100 * reliable * sprintChance ** extra + Number(profile.skills.includes(SKILLS.Dodge)) - cost - 2 * zones(v, opponent, p.cell));
        }
        units.sort((a, b) => (recoveryRanks.get(b.id) ?? -Infinity) - (recoveryRanks.get(a.id) ?? -Infinity) || distance(a.cell, target) - distance(b.cell, target) || a.id - b.id);
    }
    const priorityRecoverer = units.length && recoveryRanks.has(units[0].id) ? units[0].id : undefined;
    const options = [{ kind: 'end', value: 0 }];
    // Reserve a bounded scoring search before optional blocks, fouls and transfers.
    const scoringCandidates = [];
    const scoringCarrier = immediateScoringCarrier(v);
    if (scoringCarrier !== null && budget.remaining > 0) {
        const quota = Math.min(budget.remaining, Math.max(1, Math.floor(budget.remaining / 3)));
        const scoringBudget = new SearchBudget(quota);
        const scoringPaths = findPaths(v, scoringCarrier, scoringBudget);
        for (let i = 0; i < scoringBudget.used; i++)
            budget.take();
        for (const path of scoringPaths.paths) {
            if (path.hasBall && coords(path.destination)[0] === v.attackX)
                scoringCandidates.push({ kind: 'move', path, value: evaluatePath(v, path).total });
        }
    }
    const enemy = v.side === 0 ? 1 : 0;
    const prob = (n) => (7 - n) / 6;
    const progress = (from, to) => Math.abs(coords(from)[0] - v.attackX) - Math.abs(coords(to)[0] - v.attackX);
    const original = v;
    // Conditional scoring route after a successful reception; no dice are rolled.
    const scoringCache = new Map();
    const scoringChance = (view, q) => {
        if (q.cell === null)
            return 0;
        const distance = Math.abs(coords(q.cell)[0] - view.attackX);
        if (distance === 0)
            return 1;
        if (!view.match?.tactic || q.activated || distance > q.player.profile.ma + (q.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2))
            return 0;
        const key = JSON.stringify([q.id, view.players.map(p => [p.id, p.cell, p.status])]);
        const cached = scoringCache.get(key);
        if (cached !== undefined)
            return cached;
        // Preserve one expansion for evaluating the transfer itself.
        const quota = Math.min(32, Math.floor(Math.max(0, budget.remaining - 1) / 8));
        if (!quota)
            return 0;
        const local = new SearchBudget(quota);
        const projected = { ...view, ball: { kind: 'held', player: q.id } };
        const result = findPaths(projected, q.id, local);
        for (let i = 0; i < local.used; i++)
            budget.take();
        const chance = Math.max(0, ...result.paths.filter(p => coords(p.destination)[0] === view.attackX).map(p => p.success));
        scoringCache.set(key, chance);
        return chance;
    };
    const transfers = (view, actor, path) => {
        const v = view, held = actor;
        if (coords(held.cell)[0] === v.attackX)
            return;
        const targets = v.players.filter(q => q.id !== held.id && q.side === v.side && q.status === 'standing' && q.cell !== null);
        if (v.match?.tactic) {
            const rank = (q) => {
                const distance = Math.abs(coords(q.cell)[0] - v.attackX);
                const reach = q.player.profile.ma + (q.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
                return distance === 0 ? 2 : !q.activated && distance <= reach ? 1 : 0;
            };
            const reliability = (q) => skillChance(prob(catchThreshold(q.player.profile.ag, zones(v, enemy, q.cell), v.weather, true)), q.player.profile.skills.includes(SKILLS.Catch));
            const continuation = (q) => q.activated ? 0 : Math.min(q.player.profile.ma, Math.abs(coords(q.cell)[0] - v.attackX));
            // Within each scoring tier, explore reliable receivers with useful movement first.
            targets.sort((a, b) => rank(b) - rank(a) || (reliability(b) * (4 + continuation(b)) - reliability(a) * (4 + continuation(a))) || Math.abs(coords(a.cell)[0] - v.attackX) - Math.abs(coords(b.cell)[0] - v.attackX) || a.id - b.id);
        }
        for (const q of targets) {
            if (q.cell === null)
                continue;
            const from = held.cell, to = q.cell;
            const range = historicalPassRange(from, to);
            const canHandoff = !path && !v.used.includes('handoff') && neighbors(from).includes(to);
            const canPass = !v.used.includes('pass') && range !== null && !(v.weather === 'blizzard' && (range === 'long' || range === 'bomb'));
            if (!canHandoff && !canPass)
                continue;
            const receive = skillChance(prob(catchThreshold(q.player.profile.ag, zones(v, enemy, to), v.weather, true)), q.player.profile.skills.includes(SKILLS.Catch));
            const urgency = offensiveUrgency(v), gain = progress(from, to);
            const potential = !q.activated ? Math.min(q.player.profile.ma, Math.abs(coords(to)[0] - v.attackX)) : 0;
            const scoring = scoringChance(v, q);
            const touchdown = WEIGHTS.touchdown * scoring;
            const reward = touchdown + WEIGHTS.progress * urgency.progress * gain + Math.max(0, potential - Math.min(held.player.profile.ma, Math.abs(coords(from)[0] - v.attackX))) * 3 + (carrierSafety(v, q, to) - carrierSafety(v, held, from)) * tacticalCoefficient(v.match?.tactic, 'protection') + offensiveLaneGain(v, from, to);
            const loss = WEIGHTS.turnover * urgency.risk * contextualTurnoverCost(v, held.id);
            if (canHandoff && budget.take())
                options.push({ kind: 'handoff', player: held.id, target: q.id, value: receive * reward - (1 - receive) * loss });
            if (canPass && range !== null && budget.take()) {
                const intercept = interceptionCandidates(from, to, v.side, v.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth);
                const risk = Math.max(0, ...intercept.map(id => { const p = v.players.find(x => x.id === id); const chance = prob(interceptionThreshold(p.player.profile.ag, zones(v, v.side, p.cell), v.weather)); return p.player.profile.skills.includes(SKILLS.Catch) ? 1 - (1 - chance) ** 2 : chance; }));
                const chance = (1 - risk) * receive * skillChance(prob(passThreshold(held.player.profile.ag, range, zones(v, enemy, from), v.weather)), held.player.profile.skills.includes(SKILLS.Pass));
                const preference = tacticalCoefficient(v.match?.tactic, 'passing');
                const value = chance * (reward - touchdown) * preference + chance * touchdown - (1 - chance) * loss;
                if (path) {
                    // Compare the final successful state against the original carrier position.
                    // A failed transfer must not retain the intermediate movement reward.
                    const initial = original.players.find(p => p.id === held.id);
                    const movement = evaluatePath(original, path).movement;
                    const finalGain = WEIGHTS.progress * urgency.progress * progress(initial.cell, to)
                        + (carrierSafety(v, q, to) - carrierSafety(original, initial, initial.cell)) * tacticalCoefficient(v.match?.tactic, 'protection')
                        + offensiveLaneGain(original, initial.cell, to);
                    const transferGain = reward - touchdown - WEIGHTS.progress * urgency.progress * gain
                        - (carrierSafety(v, q, to) - carrierSafety(v, held, from)) * tacticalCoefficient(v.match?.tactic, 'protection')
                        - offensiveLaneGain(v, from, to);
                    const success = path.success * chance;
                    const combined = success * (touchdown + finalGain + transferGain + (preference - 1) * (reward - touchdown)) - (1 - success) * loss - movement;
                    options.push({ kind: 'move-pass', path, target: q.id, value: combined });
                }
                else
                    options.push({ kind: 'pass', player: held.id, target: q.id, value });
            }
        }
    };
    const prioritizeCarrier = Boolean(v.match?.tactic && !v.bonus && held !== undefined && held.side === v.side && eligible(v, held));
    if (!v.bonus && held && held.side === v.side && eligible(v, held) && held.status === 'standing')
        transfers(v, held);
    for (let i = 0; i < units.length && budget.remaining; i++) {
        const p = units[i];
        if (p.status === 'standing')
            for (const q of v.players) {
                if (q.side === p.side || q.status !== 'standing' || q.cell === null || !neighbors(p.cell).includes(q.cell))
                    continue;
                if (!budget.take())
                    break;
                const value = expectedBlock(v, p.id, q.id);
                options.push({ kind: 'block', player: p.id, target: q.id, value });
            }
        if (!v.used.includes('foul') && p.status === 'standing' && v.ball.kind !== 'held' || !v.used.includes('foul') && p.status === 'standing' && v.ball.kind === 'held' && v.ball.player !== p.id) {
            for (const q of v.players) {
                if (q.side === p.side || q.cell === null || !['prone', 'stunned'].includes(q.status) || !neighbors(p.cell).includes(q.cell) || !budget.take())
                    continue;
                const assist = (side, at, exclude) => v.players.filter(x => x.id !== exclude && x.side === side && x.status === 'standing' && x.cell !== null && neighbors(at).includes(x.cell) && zones(v, side === 0 ? 1 : 0, x.cell) === 0).length;
                const mod = assist(p.side, q.cell, p.id) - assist(q.side, p.cell, q.id);
                let broken = 0, caught = 0;
                for (let x = 1; x <= 6; x++)
                    for (let y = 1; y <= 6; y++) {
                        const hit = x + y + mod > q.player.profile.av;
                        broken += Number(hit);
                        caught += x === y ? 1 : hit ? 1 / 6 : 0;
                    }
                options.push({ kind: 'foul', player: p.id, target: q.id, value: 24 * broken / 36 - 60 * caught / 36 });
            }
        }
        // Evaluate direct transfers before movement can exhaust the last eligible player's budget.
        const ordinaryShare = Math.max(1, Math.floor(budget.remaining / (units.length - i)));
        const carrierPriority = prioritizeCarrier && p.id === held?.id;
        const share = Math.min(budget.remaining, carrierPriority || p.id === priorityRecoverer ? Math.max(ordinaryShare, Math.floor(budget.remaining / (carrierPriority && OFFENSE_EXPERIMENT.carrierQuota ? 2 : 3))) : p.id === priorityBlitzer ? Math.max(ordinaryShare, Math.floor(budget.remaining / 4)) : ordinaryShare);
        // Reserve a bounded part of the player's share for local tactical alternatives.
        // The final portion pays for blitz evaluations rather than path expansions.
        const canBlitz = !v.used.includes('blitz');
        const reserve = canBlitz && share >= 8 ? Math.max(1, Math.floor(share / (p.id === priorityBlitzer ? 4 : 8))) : 0;
        const localShare = canBlitz && share >= 8 ? Math.max(1, Math.floor(share / 3)) : 0;
        const local = new SearchBudget(share - localShare - reserve), result = findPaths(v, p.id, local);
        const alternative = new SearchBudget(localShare);
        const nearby = findPaths(v, p.id, alternative, false, 'local');
        for (let j = 0; j < result.expanded + nearby.expanded; j++)
            budget.take();
        const unique = new Map();
        for (const path of [...result.paths, ...nearby.paths]) {
            const key = JSON.stringify(path.steps);
            if (!unique.has(key))
                unique.set(key, path);
        }
        if (v.match?.tactic && !v.bonus && !v.used.includes('pass') && p.id === held?.id) {
            const paths = [...unique.values()].filter(path => path.hasBall && path.destination !== p.cell && coords(path.destination)[0] !== v.attackX).sort((a, b) => evaluatePath(v, b).total - evaluatePath(v, a).total).slice(0, 2);
            for (const path of paths) {
                const actor = { ...p, cell: path.destination, status: 'standing' };
                transfers({ ...v, players: v.players.map(q => q.id === p.id ? actor : q) }, actor, path);
            }
        }
        let blitzRemaining = reserve;
        // Prioritize paths adjacent to the opposing carrier, then safer paths, before spending Blitz quota.
        const paths = [...unique.values()].sort((a, b) => { const target = held?.side === enemy ? held.cell : null; return (target == null ? 0 : Number(distance(b.destination, target) === 1) - Number(distance(a.destination, target) === 1)) || b.success - a.success || a.spent - b.spent || a.destination - b.destination; });
        for (const path of paths) {
            const value = evaluatePath(v, path).total;
            options.push({ kind: 'move', path, value });
            if (v.used.includes('blitz') || path.hasBall && coords(path.destination)[0] === v.attackX)
                continue;
            const profile = p.player.profile, limit = profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
            if (path.spent >= limit)
                continue;
            for (const q of v.players) {
                if (q.side === p.side || q.status !== 'standing' || q.cell === null || !neighbors(path.destination).includes(q.cell) || blitzRemaining <= 0 || !budget.take())
                    continue;
                blitzRemaining--;
                const projected = { ...v, ball: path.hasBall ? { kind: 'held', player: p.id } : v.ball, players: v.players.map(x => x.id === p.id ? { ...x, cell: path.destination, status: 'standing' } : x) };
                const gfi = movementCheck(profile.ag, 0, 0, path.spent, profile.ma, profile.skills.includes(SKILLS.Sprint), v.weather).gfi;
                const chance = gfi === null ? 1 : prob(gfi);
                options.push({ kind: 'blitz', path, target: q.id, value: value + path.success * (chance * expectedBlock(projected, p.id, q.id) - (1 - chance) * WEIGHTS.turnover) - .25 });
            }
        }
    }
    // Merge scoring routes discovered by both searches, retaining one best route.
    if (scoringCarrier !== null) {
        for (let i = options.length - 1; i >= 0; i--) {
            const option = options[i];
            if (option.kind === 'move' && option.path.player === scoringCarrier && option.path.hasBall && coords(option.path.destination)[0] === v.attackX) {
                scoringCandidates.push(option);
                options.splice(i, 1);
            }
        }
        scoringCandidates.sort((a, b) => b.value - a.value || b.path.success - a.path.success || a.path.spent - b.path.spent || a.path.destination - b.path.destination);
        // A certain immediate score takes precedence over speculative preparation.
        // Risky scoring routes retain their normal expected-value comparison.
        const certain = scoringCandidates.find(option => option.path.success === 1);
        if (certain)
            return [certain, ...options.sort((a, b) => b.value - a.value)];
        if (scoringCandidates.length)
            options.push(scoringCandidates[0]);
    }
    // Prefer useful risk-free preparation over a marginally better risky carrier action.
    // Never delay an immediate scoring route or override a decisive transfer.
    const ranked = options.sort((a, b) => b.value - a.value);
    // R07.8: bounded two-action preparation, only when ordinary policy would stop.
    if (ranked[0]?.kind === 'end') {
        const prepared = coordinatedAdvance(v, ranked, budget, coordination);
        if (prepared)
            return [prepared, ...ranked.filter(option => option !== prepared)];
    }
    const best = ranked[0];
    if (v.match?.tactic && !v.bonus && held?.side === v.side && best?.kind === 'move' && best.path.player === held.id && best.path.success < 1 && coords(best.path.destination)[0] !== v.attackX) {
        const preparation = ranked.findIndex(option => option.kind === 'move' && option.path.player !== held.id && !option.path.hasBall && option.path.success === 1 && option.value > 0 && option.value >= best.value * .85);
        if (preparation > 0) {
            const [safe] = ranked.splice(preparation, 1);
            ranked.unshift(safe);
        }
    }
    if (v.ball.kind === 'loose') {
        const recovery = ranked.find(option => option.kind === 'move' && option.path.hasBall);
        if (recovery && best === recovery) {
            const index = ranked.findIndex(option => recoveryPreparation(v, option, recovery));
            if (index > 0) {
                const [safe] = ranked.splice(index, 1);
                ranked.unshift(safe);
            }
        }
    }
    if (best && (best.kind === 'block' || best.kind === 'blitz')) {
        const index = ranked.findIndex(option => offensivePreparation(v, option, best));
        if (index > 0) {
            const [safe] = ranked.splice(index, 1);
            ranked.unshift(safe);
        }
    }
    return ranked;
}
// Prefer useful safe support before optional contact, not before opening the carrier's lane.
export function coordinatedAdvance(v, options, budget, audit) {
    const reject = (reason) => { if (audit)
        audit.rejected[reason] = (audit.rejected[reason] ?? 0) + 1; };
    if (audit) {
        audit.attempted = true;
        audit.reason = 'context';
    }
    if (!v.match?.tactic || v.bonus || v.ball.kind !== 'held')
        return null;
    const id = v.ball.player, carrier = v.players.find(p => p.id === id);
    if (audit)
        audit.reason = 'carrier-ineligible';
    if (!carrier || carrier.side !== v.side || carrier.cell === null || !eligible(v, carrier))
        return null;
    const origin = carrier.cell, forward = (at) => Math.abs(coords(origin)[0] - v.attackX) - Math.abs(coords(at)[0] - v.attackX);
    const moves = options.filter((o) => o.kind === 'move' && o.path.success === 1);
    const routes = moves.filter(o => o.path.player === id && o.path.hasBall && forward(o.path.destination) > 0).slice(0, 4);
    const supports = moves.filter(o => o.path.player !== id && !o.path.hasBall).slice(0, 12);
    if (audit) {
        audit.routes = routes.length;
        audit.supports = supports.length;
        audit.reason = !routes.length ? 'no-route' : !supports.length ? 'no-support' : 'no-positive-pair';
    }
    let best = null, bestGain = 0, checked = 0;
    const finish = () => { if (audit) {
        audit.selected = best !== null;
        if (best)
            audit.reason = 'selected';
    } return best; };
    for (const route of routes)
        for (const support of supports) {
            if (checked >= 24 || !budget.take()) {
                if (audit)
                    audit.reason = checked >= 24 ? 'pair-limit' : 'budget';
                return finish();
            }
            checked++;
            if (audit)
                audit.checked++;
            const at = support.path.destination, target = route.path.destination;
            if (distance(at, target) !== 1 || route.path.steps.some(step => step.kind !== 'stand' && step.to === at)) {
                reject('geometry');
                continue;
            }
            const actor = v.players.find(p => p.id === support.path.player);
            if (!actor || actor.cell === null || !eligible(v, actor)) {
                reject('actor');
                continue;
            }
            const projected = { ...v, players: v.players.map(p => p.id === actor.id ? { ...p, cell: at, status: 'standing', activated: true } : p) };
            const gain = carrierSafety(projected, carrier, target) - carrierSafety(v, carrier, target);
            if (gain <= 0) {
                reject('no-safety-gain');
                continue;
            }
            const next = evaluatePath(projected, route.path).total;
            const combined = support.value + next;
            if (next > 0 && combined > bestGain) {
                bestGain = combined;
                best = support;
            }
            else
                reject(next <= 0 ? 'route-nonpositive' : 'combined-not-better');
        }
    return finish();
}
export function offensivePreparation(v, preparation, contact) {
    if (!v.match?.tactic || v.bonus || v.ball.kind !== 'held' || v.match.turns[v.side] >= (v.match.turnsPerHalf ?? 8))
        return false;
    if (contact.kind !== 'block' && contact.kind !== 'blitz')
        return false;
    const carrier = v.players.find(p => p.id === (v.ball.kind === 'held' ? v.ball.player : -1) && p.side === v.side);
    if (!carrier || carrier.cell === null)
        return false;
    const actor = contact.kind === 'block' ? contact.player : contact.path.player;
    if (actor === carrier.id || carrierLaneValue(v, contact.target) > 0)
        return false;
    if (preparation.kind !== 'move' || preparation.path.hasBall || preparation.path.success !== 1 || preparation.value <= 0 || preparation.value < contact.value * .85)
        return false;
    if (preparation.path.player === actor || preparation.path.player === carrier.id)
        return false;
    if (contact.kind === 'blitz' && contact.path.steps.some(step => step.kind !== 'stand' && step.to === preparation.path.destination))
        return false;
    const unit = v.players.find(p => p.id === preparation.path.player);
    return !!unit && unit.cell !== null && distance(preparation.path.destination, carrier.cell) <= 2 && distance(preparation.path.destination, carrier.cell) < distance(unit.cell, carrier.cell);
}
// A preparation move protects a loose ball without spending the intended recoverer.
export function recoveryPreparation(v, preparation, recovery) {
    if (!v.match?.tactic || v.bonus || v.ball.kind !== 'loose' || v.match.turns[v.side] >= (v.match.turnsPerHalf ?? 8))
        return false;
    if (preparation.kind !== 'move' || preparation.path.hasBall || preparation.path.success !== 1 || preparation.value <= 0)
        return false;
    if (recovery.kind !== 'move' || !recovery.path.hasBall || recovery.path.success < .5 || recovery.path.success >= .8 || preparation.path.player === recovery.path.player)
        return false;
    const target = v.ball.cell, enemy = v.side === 0 ? 1 : 0;
    if (zones(v, enemy, target) === 0 || zones(v, v.side, target) >= 2)
        return false;
    const actor = v.players.find(p => p.id === preparation.path.player);
    if (!actor || actor.cell === null || actor.status === 'standing' && neighbors(actor.cell).includes(target))
        return false;
    if (recovery.path.steps.some(step => step.kind !== 'stand' && step.to === preparation.path.destination))
        return false;
    return neighbors(preparation.path.destination).includes(target);
}
export function immediateQuota(v, budget) {
    const ordinary = Math.ceil(budget.remaining / Math.max(1, Math.min(4, v.players.filter(p => eligible(v, p)).length)));
    return immediateScoringCarrier(v) !== null ? Math.max(ordinary, Math.ceil(budget.remaining / 2)) : ordinary;
}
export function immediateCandidates(v, budget, coordination) {
    const local = new SearchBudget(immediateQuota(v, budget));
    const choices = candidates(v, local, coordination);
    for (let i = 0; i < local.used; i++)
        budget.take();
    return choices;
}
export function chooseA(v, budget) { return immediateCandidates(v, budget)[0]; }
export function settleDice(d, match, actionValue = 0) {
    for (let i = 0; d.pending && i < 2048; i++) {
        d.resolveFailure(chooseRetry(d, match, actionValue));
    }
    if (d.pending)
        throw new Error('Résolution des dés non terminée');
}
// Compare at most three initial directions; retain the existing deterministic chain fallback.
export function choosePush(v, attacker, defender, defenderDown = false) {
    const players = v.players.flatMap(p => p.cell === null ? [] : [{ id: p.id, side: p.side, cell: p.cell, standing: p.status === 'standing' }]);
    const carrier = v.ball.kind === 'held' ? v.players.find(p => p.id === (v.ball.kind === 'held' ? v.ball.player : -1)) : undefined;
    const ownCarrier = carrier?.side === v.side ? carrier : undefined;
    let best, bestValue = -Infinity;
    for (let first = 0; first < 3; first++) {
        for (let n = 1; n <= players.length; n++) {
            const choices = Array(n).fill(0);
            choices[0] = first;
            let plan;
            try {
                plan = planPush(players, attacker, defender, choices, false, v.ball.kind === 'loose' && !v.bonus ? v.ball.cell : null, carrier?.id ?? null);
            }
            catch {
                continue;
            }
            let value = 0;
            const projected = plan.steps.reduce((map, step) => map.set(step.id, step.to), new Map());
            const carrierCell = ownCarrier ? projected.has(ownCarrier.id) ? projected.get(ownCarrier.id) : ownCarrier.cell : null;
            for (const step of plan.steps) {
                const p = players.find(q => q.id === step.id);
                if (step.to === null) {
                    value += p.side === v.side ? -40 : 40;
                    if (step.id === ownCarrier?.id)
                        value -= 1000;
                    continue;
                }
                if (p.side !== v.side && p.standing && carrierCell != null) {
                    const before = distance(step.from, ownCarrier.cell), after = distance(step.to, carrierCell);
                    value += 4 * (Math.min(3, after) - Math.min(3, before));
                    if (!(step.id === defender && defenderDown)) {
                        const [cx, cy] = coords(carrierCell), forward = cx + (v.attackX === 25 ? 1 : -1);
                        if (forward >= 0 && forward <= 25)
                            for (let dy = -1; dy <= 1; dy++) {
                                if (cy + dy < 0 || cy + dy > 14)
                                    continue;
                                const at = (cy + dy) * 26 + forward;
                                value += 3 * (Number(neighbors(step.from).includes(at)) - Number(neighbors(step.to).includes(at)));
                            }
                    }
                }
            }
            value -= plan.bounce.length * 5;
            if (value > bestValue) {
                bestValue = value;
                best = choices;
            }
            break;
        }
    }
    if (!best)
        throw new Error('Poussée automatique non résolue');
    return best;
}
export function resolveBlockA(d, match, actionValue = 0) {
    let b = d.blockPending;
    const a = d.activation;
    if (!b || !a)
        throw new Error('Blocage absent');
    const view = d.tacticalView(), v = match ? { ...view, match } : view, actor = d.player(a.id), target = d.player(b.target);
    let values = b.faces.map(f => faceValue(v, a.id, b.target, f));
    let index = 0;
    for (let i = 1; i < values.length; i++)
        if (b.plan.chooser === v.side ? values[i] > values[index] : values[i] < values[index])
            index = i;
    // Reroll only an unavoidable attacker knockdown, when the expected alternative justifies it.
    if (blockOutcome(b.faces[index], actor.player.profile.skills, target.player.profile.skills).attackerDown) {
        const remaining = match && !v.bonus ? Math.max(1, (match.turnsPerHalf ?? 8) + 1 - match.turns[v.side]) : 8;
        const carrier = v.ball.kind === 'held' && (v.ball.player === a.id || v.ball.player === b.target);
        const available = !b.retried && v.teamRerollAvailable;
        const improvement = available ? expectedBlock(v, a.id, b.target) - values[index] : 0;
        const safeFaces = [0, 1, 2, 2, 3, 4].filter(f => !blockOutcome(f, actor.player.profile.skills, target.player.profile.skills).attackerDown).length / 6;
        const chance = b.plan.chooser === v.side ? 1 - (1 - safeFaces) ** b.plan.dice : safeFaces ** b.plan.dice;
        const unactivated = v.players.filter(q => q.id !== a.id && q.side === v.side && q.cell !== null && !q.activated && (q.status === 'standing' || q.status === 'prone')).length;
        const activationBonus = chance * Math.min(50, unactivated * 5);
        const sufficient = improvement + activationBonus > (remaining <= 1 ? 0 : Math.min(80, 20 * remaining / Math.max(1, d.rerolls[v.side])));
        // Do not reserve a reroll for a future turn if the stock covers every remaining turn.
        const surplus = !v.bonus && !!match && d.rerolls[v.side] >= remaining;
        const strategic = carrier || remaining <= 2 || actionValue + activationBonus > 10 || surplus;
        const retry = available && sufficient && strategic;
        const reason = retry ? 'team_used' : b.retried ? 'already_retried' : !available ? (d.teamRetryUnavailableReason(a.id) ?? 'rule_forbidden') : !sufficient ? 'insufficient_gain' : 'strategic_reserve';
        d.recordAiRetryDecision({ player: a.id, check: 'block', decision: retry ? 'team' : 'decline', reason, stock: d.rerolls[v.side], remaining, unactivated, chance, possession: v.ball.kind === 'held' && v.ball.player === a.id, bonus: v.bonus });
        if (retry) {
            d.rerollBlock();
            b = d.blockPending;
            values = b.faces.map(f => faceValue(v, a.id, b.target, f));
            index = 0;
            for (let i = 1; i < values.length; i++)
                if (b.plan.chooser === v.side ? values[i] > values[index] : values[i] < values[index])
                    index = i;
        }
    }
    const outcome = blockOutcome(b.faces[index], actor.player.profile.skills, target.player.profile.skills);
    let choices = [];
    if (outcome.push) {
        choices = choosePush(v, a.id, b.target, outcome.defenderDown);
    }
    d.resolveBlock(b.plan.chooser, index, choices, false);
    settleDice(d, match, actionValue);
}
// Normal turn only. Unsupported phases are reported, never treated as a successful match.
export function playTurn(d, budget, ceiling, choose, onFallback, match) {
    const side = d.side, startUsed = budget.used, bonus = d.bonusActive;
    let actions = 0, fallbackExpanded = 0;
    const result = (ended, reason) => ({ side, expanded: budget.used - startUsed, actions, ended, reason });
    if (budget.limit > ceiling)
        throw new Error('Budget IA dépassé');
    if (d.tacticalView().blocked || d.activation)
        return result(false, 'blocked');
    for (let i = 0; i < 32; i++) {
        if (d.closed || d.scorer !== null)
            return result(true, 'score');
        if (d.side !== side || d.bonusActive !== bonus)
            return result(true, 'phase-change');
        if (d.tacticalView().blocked)
            return result(false, 'blocked');
        if (d.turnover) {
            d.endTurn();
            return result(true, 'turnover');
        }
        const view = d.tacticalView(), context = match ? { ...view, match } : view;
        let decision = choose(context, budget);
        // A positive side action must not mask a reasonably safe recovery.
        // Search all eligible players with the existing bounded rescue allowance.
        const recoveryNeeded = !view.bonus && view.ball.kind === 'loose' && !(decision.kind === 'move' && decision.path.hasBall && decision.path.success >= .5);
        if (decision.kind === 'end' || recoveryNeeded) {
            const report = fallback(context, decision.kind !== 'end');
            fallbackExpanded += report.expanded;
            if (fallbackExpanded > FALLBACK_CONFIG.maxExpanded)
                throw Error('Plafond secours dépassé');
            if (recoveryPreparation(context, decision, report.decision))
                onFallback?.({ ...report, decision });
            else if (decision.kind === 'end' || report.decision.kind !== 'end') {
                onFallback?.(report);
                decision = report.decision;
            }
            else
                onFallback?.({ ...report, decision });
        }
        if (decision.kind === 'end') {
            d.endTurn();
            return result(true, 'end-turn');
        }
        actions++;
        if (decision.kind === 'block') {
            d.begin(decision.player, 'block');
            d.startBlock(decision.target);
            resolveBlockA(d, match, decision.value);
        }
        else if (decision.kind === 'pass' || decision.kind === 'handoff' || decision.kind === 'foul') {
            d.begin(decision.player, decision.kind);
            if (decision.kind === 'foul') {
                d.foul(decision.target);
                if (d.foulPending !== null)
                    d.resolveEjection(d.bribes[side] > 0);
            }
            else if (decision.kind === 'handoff')
                d.handoff(decision.target);
            else {
                d.declarePass(d.player(decision.target).cell, 'historical-chart-v1', HISTORICAL_PASS_CHART.interceptionWidth);
                const choices = [...d.interceptionOptions].sort((a, b) => { const score = (id) => { const p = d.player(id), n = interceptionThreshold(p.player.profile.ag, d.zone(side, p.cell), d.weather), chance = (7 - n) / 6; return p.player.profile.skills.includes(SKILLS.Catch) ? 1 - (1 - chance) ** 2 : chance; }; return score(b) - score(a) || a - b; });
                if (choices.length)
                    d.chooseInterception(side === 0 ? 1 : 0, choices[0]);
            }
            settleDice(d, match, decision.value);
        }
        else if (decision.kind === 'move' || decision.kind === 'blitz' || decision.kind === 'move-pass') {
            d.begin(decision.path.player, decision.kind === 'move-pass' ? 'pass' : decision.kind);
            for (const step of decision.path.steps) {
                if (d.turnover || d.closed || d.scorer !== null || d.tacticalView().blocked || d.side !== side)
                    break;
                if (step.kind === 'stand')
                    d.stand();
                else if (step.kind === 'step')
                    d.step(step.to);
                else
                    d.leap(step.to);
                settleDice(d, match, decision.value);
            }
            if (decision.kind === 'move-pass' && d.activation && !d.turnover && !d.closed && !d.tacticalView().blocked && d.side === side) {
                const ball = d.tacticalView().ball;
                if (ball.kind === 'held' && ball.player === decision.path.player) {
                    d.declarePass(d.player(decision.target).cell, 'historical-chart-v1', HISTORICAL_PASS_CHART.interceptionWidth);
                    const choices = [...d.interceptionOptions].sort((a, b) => { const score = (id) => { const p = d.player(id); return skillChance((7 - interceptionThreshold(p.player.profile.ag, d.zone(side, p.cell), d.weather)) / 6, p.player.profile.skills.includes(SKILLS.Catch)); }; return score(b) - score(a) || a - b; });
                    if (choices.length)
                        d.chooseInterception(side === 0 ? 1 : 0, choices[0]);
                    settleDice(d, match, decision.value);
                }
            }
            if (decision.kind === 'blitz' && d.activation && !d.turnover && !d.closed && !d.tacticalView().blocked) {
                d.startBlock(decision.target);
                settleDice(d, match, decision.value);
                if (d.blockPending)
                    resolveBlockA(d, match, decision.value);
            }
            if (d.activation && !d.turnover && !d.closed && !d.tacticalView().blocked)
                d.finishAction();
        }
        d.assertConsistent();
    }
    throw new Error('Limite de sécurité des activations dépassée');
}
export function playTurnA(d, budget = new SearchBudget(AI_CONFIG.A.budget)) { return playTurn(d, budget, AI_CONFIG.A.budget, chooseA); }
