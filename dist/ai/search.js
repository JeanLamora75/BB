import { coords } from '../index.js';
import { AI_CONFIG, SearchBudget } from './paths.js';
import { candidates, chooseA, playTurn } from './policy-a.js';
// Project only successful movement outcomes. Blocks remain terminal branches:
// we do not invent their uncertain displacement, injury or ball consequences.
export function projectMove(v, d) {
    const p = d.path;
    const players = v.players.map(q => q.id === p.player ? { ...q, cell: p.destination, status: 'standing', activated: true, spent: p.spent, leapUsed: q.leapUsed || p.steps.some(s => s.kind === 'leap') } : q);
    const ball = p.hasBall ? { kind: 'held', player: p.player } : v.ball;
    return { ...v, players, ball, activation: null };
}
function terminal(v, d) { return d.kind !== 'move' || d.path.hasBall && coords(d.path.destination)[0] === v.attackX; }
function localCandidates(v, budget, quota) {
    const local = new SearchBudget(Math.min(budget.remaining, quota));
    const result = candidates(v, local);
    for (let i = 0; i < local.used; i++)
        budget.take();
    return result;
}
// A bounded beam over successive activations, not a simulation of future dice.
// Rewards of later decisions are discounted by the probability of reaching them.
export function search(level, v, budget) {
    const config = AI_CONFIG[level], before = budget.used;
    if (budget.limit > config.budget)
        throw new Error('Budget IA dépassé');
    const stop = { kind: 'end', value: 0 };
    if (level === 'A') {
        const decision = chooseA(v, budget);
        return { decision, sequence: [decision], value: decision.value, expanded: budget.used - before, depthReached: decision.kind === 'end' ? 0 : 1, projections: 0 };
    }
    let beam = [{ view: v, sequence: [], value: 0, probability: 1, terminal: false }], best = { ...beam[0], sequence: [stop], terminal: true };
    let depthReached = 0, projections = 0;
    for (let depth = 0; depth < config.depth && budget.remaining; depth++) {
        const next = [];
        const quota = Math.max(1, Math.floor(budget.remaining / ((config.depth - depth) * Math.max(1, beam.length))));
        for (const n of beam) {
            if (n.terminal)
                continue;
            const choices = localCandidates(n.view, budget, quota).slice(0, config.width);
            for (const decision of choices) {
                if (decision.kind === 'end')
                    continue;
                if (!budget.take())
                    break;
                const done = terminal(n.view, decision);
                const projected = decision.kind === 'move' && !done ? projectMove(n.view, decision) : n.view;
                if (projected !== n.view)
                    projections++;
                const child = { view: projected, sequence: [...n.sequence, decision], value: n.value + n.probability * decision.value, probability: n.probability * (decision.kind === 'move' ? decision.path.success : 1), terminal: done };
                depthReached = Math.max(depthReached, child.sequence.length);
                if (child.value > best.value)
                    best = child;
                if (!done)
                    next.push(child);
            }
        }
        beam = next.sort((a, b) => b.value - a.value).slice(0, config.width);
        if (!beam.length)
            break;
    }
    return { decision: best.sequence[0], sequence: best.sequence, value: best.value, expanded: budget.used - before, depthReached, projections };
}
export function playTurnLevel(d, level, budget = new SearchBudget(AI_CONFIG[level].budget)) {
    return playTurn(d, budget, AI_CONFIG[level].budget, (v, b) => search(level, v, b).decision);
}
/** Preserve the executor and decision policy; observe only their existing outputs. */
export function diagnoseTurn(d, level, budget = new SearchBudget(AI_CONFIG[level].budget), match) {
    const side = d.side, bonus = d.bonusActive, budgetBefore = budget.used;
    const decisions = [];
    let currentView;
    let result = null, error = null, fallbackExpanded = 0, fallbackDecisions = 0;
    const fallbackExamined = new Set();
    try {
        result = playTurn(d, budget, AI_CONFIG[level].budget, (v, b) => {
            currentView = v;
            const remainingBefore = b.remaining, report = search(level, match ? { ...v, match } : v, b), decision = report.decision;
            decisions.push({ selected: decision.kind,
                player: decision.kind === 'end' ? null : 'path' in decision ? decision.path.player : decision.player,
                target: 'target' in decision ? decision.target : null,
                destination: 'path' in decision ? decision.path.destination : null,
                ballBefore: v.ball, origin: decision.kind === 'end' ? null : v.players.find(p => p.id === ('path' in decision ? decision.path.player : decision.player))?.cell ?? null,
                value: report.value, hypotheticalSequence: report.sequence.map(x => x.kind),
                expanded: report.expanded, depthReached: report.depthReached, projections: report.projections,
                remainingBefore, remainingAfter: b.remaining, budgetStop: false });
            return decision;
        }, report => {
            fallbackExpanded += report.expanded;
            fallbackDecisions++;
            for (const id of report.examined)
                fallbackExamined.add(id);
            const d = report.decision, last = decisions[decisions.length - 1];
            decisions[decisions.length - 1] = { ...last, selected: d.kind, player: d.kind === 'end' ? null : 'path' in d ? d.path.player : d.player, target: 'target' in d ? d.target : null, destination: 'path' in d ? d.path.destination : null, origin: d.kind === 'end' ? null : currentView?.players.find(p => p.id === ('path' in d ? d.path.player : d.player))?.cell ?? null, value: d.value, fallback: { selected: d.kind, player: d.kind === 'end' ? null : 'path' in d ? d.path.player : d.player, destination: 'path' in d ? d.path.destination : null, value: d.value, expanded: report.expanded, examined: report.examined } };
        }, match);
    }
    catch (e) {
        error = e instanceof Error ? e.message : String(e);
    }
    return { level, side, bonus, budgetLimit: budget.limit, budgetBefore, budgetAfter: budget.used,
        expanded: budget.used - budgetBefore, depthReached: Math.max(0, ...decisions.map(x => x.depthReached)),
        projections: decisions.reduce((n, x) => n + x.projections, 0), decisions,
        actions: result?.actions ?? null, ended: result?.ended ?? false, reason: result?.reason ?? 'exception',
        fallbackExpanded, fallbackDecisions, fallbackExamined: [...fallbackExamined].sort((a, b) => a - b), error, budgetExhausted: budget.remaining === 0, budgetStops: decisions.filter(x => x.budgetStop).length };
}
