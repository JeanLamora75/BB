import { fallback, FALLBACK_CONFIG } from './fallback.js';
import { coords, neighbors, SKILLS } from '../index.js';
import { blockOutcome } from '../match/block.js';
import { planPush } from '../match/push.js';
import { AI_CONFIG, SearchBudget, eligible, findPaths } from './paths.js';
import { offensiveUrgency, skillChance, carrierSafety } from './offense.js';
import { chooseRetry } from './rerolls.js';
import { expectedBlock, faceValue } from './block-evaluation.js';
import { evaluatePath, WEIGHTS } from './evaluation.js';
import { catchThreshold } from '../match/ball.js';
import { historicalPassRange, passThreshold, interceptionCandidates, interceptionThreshold, HISTORICAL_PASS_CHART } from '../match/pass.js';
import { movementCheck } from '../match/rules.js';
import { zones } from './paths.js';
const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
// A uses a deterministic per-player share of the remaining turn budget.
export function candidates(v, budget) {
    if (v.blocked || v.turnover || v.activation)
        return [{ kind: 'end', value: 0 }];
    const ball = v.ball, held = ball.kind === 'held' ? v.players.find(p => p.id === ball.player) : undefined;
    const focus = ball.kind === 'loose' || ball.kind === 'airborne' ? ball.cell : held?.cell ?? null;
    const units = v.players.filter(p => eligible(v, p)).sort((a, b) => Number(b.id === held?.id) - Number(a.id === held?.id) || (focus === null ? 0 : distance(a.cell, focus) - distance(b.cell, focus)) || a.id - b.id);
    const options = [{ kind: 'end', value: 0 }];
    const enemy = v.side === 0 ? 1 : 0;
    const prob = (n) => (7 - n) / 6;
    const progress = (from, to) => Math.abs(coords(from)[0] - v.attackX) - Math.abs(coords(to)[0] - v.attackX);
    // Direct transfers: only standing friendly targets, conservative probability.
    if (!v.bonus && held && held.side === v.side && eligible(v, held) && held.status === 'standing' && coords(held.cell)[0] !== v.attackX) {
        for (const q of v.players) {
            if (q.id === held.id || q.side !== v.side || q.status !== 'standing' || q.cell === null)
                continue;
            const from = held.cell, to = q.cell, receive = skillChance(prob(catchThreshold(q.player.profile.ag, zones(v, enemy, to), v.weather, true)), q.player.profile.skills.includes(SKILLS.Catch));
            const urgency = offensiveUrgency(v), gain = progress(from, to);
            const potential = !q.activated ? Math.min(q.player.profile.ma, Math.abs(coords(to)[0] - v.attackX)) : 0;
            const reward = (coords(to)[0] === v.attackX ? WEIGHTS.touchdown : 0) + WEIGHTS.progress * urgency.progress * gain + Math.max(0, potential - Math.min(held.player.profile.ma, Math.abs(coords(from)[0] - v.attackX))) * 3 + carrierSafety(v, q, to) - carrierSafety(v, held, from);
            const loss = WEIGHTS.turnover * urgency.risk;
            if (!v.used.includes('handoff') && neighbors(from).includes(to) && budget.take())
                options.push({ kind: 'handoff', player: held.id, target: q.id, value: receive * reward - (1 - receive) * loss });
            const range = historicalPassRange(from, to);
            if (!v.used.includes('pass') && range !== null && !(v.weather === 'blizzard' && (range === 'long' || range === 'bomb')) && budget.take()) {
                const intercept = interceptionCandidates(from, to, v.side, v.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth);
                const risk = Math.max(0, ...intercept.map(id => { const p = v.players.find(x => x.id === id); const chance = prob(interceptionThreshold(p.player.profile.ag, zones(v, v.side, p.cell), v.weather)); return p.player.profile.skills.includes(SKILLS.Catch) ? 1 - (1 - chance) ** 2 : chance; }));
                const chance = (1 - risk) * receive * skillChance(prob(passThreshold(held.player.profile.ag, range, zones(v, enemy, from), v.weather)), held.player.profile.skills.includes(SKILLS.Pass));
                options.push({ kind: 'pass', player: held.id, target: q.id, value: chance * reward - (1 - chance) * loss });
            }
        }
    }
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
        const share = Math.min(budget.remaining, Math.max(1, Math.floor(budget.remaining / (units.length - i))));
        // Reserve a bounded part of the player's share for local tactical alternatives.
        // The final portion pays for blitz evaluations rather than path expansions.
        const canBlitz = !v.used.includes('blitz');
        const reserve = canBlitz && share >= 8 ? Math.max(1, Math.floor(share / 8)) : 0;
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
    return options.sort((a, b) => b.value - a.value);
}
export function chooseA(v, budget) { return candidates(v, budget)[0]; }
export function settleDice(d, match, actionValue = 0) {
    for (let i = 0; d.pending && i < 2048; i++) {
        d.resolveFailure(chooseRetry(d, match, actionValue));
    }
    if (d.pending)
        throw new Error('Résolution des dés non terminée');
}
function resolveBlockA(d, match, actionValue = 0) {
    let b = d.blockPending;
    const a = d.activation;
    if (!b || !a)
        throw new Error('Blocage absent');
    const v = d.tacticalView(), actor = d.player(a.id), target = d.player(b.target);
    let values = b.faces.map(f => faceValue(v, a.id, b.target, f));
    let index = 0;
    for (let i = 1; i < values.length; i++)
        if (b.plan.chooser === v.side ? values[i] > values[index] : values[i] < values[index])
            index = i;
    // Reroll only an unavoidable attacker knockdown, when the expected alternative justifies it.
    if (!b.retried && v.teamRerollAvailable && b.plan.chooser === v.side && blockOutcome(b.faces[index], actor.player.profile.skills, target.player.profile.skills).attackerDown) {
        const remaining = match && !v.bonus ? Math.max(1, (match.turnsPerHalf ?? 8) + 1 - match.turns[v.side]) : 8;
        const carrier = v.ball.kind === 'held' && (v.ball.player === a.id || v.ball.player === b.target);
        const improvement = expectedBlock(v, a.id, b.target) - values[index];
        if (improvement > (remaining <= 1 ? 0 : Math.min(80, 20 * remaining / Math.max(1, d.rerolls[v.side]))) && (carrier || remaining <= 2 || actionValue > 10)) {
            d.rerollBlock();
            b = d.blockPending;
            values = b.faces.map(f => faceValue(v, a.id, b.target, f));
            index = 0;
            for (let i = 1; i < values.length; i++)
                if (values[i] > values[index])
                    index = i;
        }
    }
    const outcome = blockOutcome(b.faces[index], actor.player.profile.skills, target.player.profile.skills);
    let choices = [];
    if (outcome.push) {
        const players = v.players.flatMap(p => p.cell === null ? [] : [{ id: p.id, side: p.side, cell: p.cell, standing: p.status === 'standing' }]);
        // Deterministic first legal complete push plan, bounded by roster length.
        let found = false;
        for (let n = 1; n <= players.length && !found; n++) {
            choices = Array(n).fill(0);
            try {
                planPush(players, a.id, b.target, choices, false);
                found = true;
            }
            catch { /* try longer chain */ }
        }
        if (!found)
            throw new Error('Poussée automatique non résolue');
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
            if (decision.kind === 'end' || report.decision.kind !== 'end') {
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
        else if (decision.kind === 'move' || decision.kind === 'blitz') {
            d.begin(decision.path.player, decision.kind);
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
