import { coords } from '../../index.js';
import { eligible } from '../paths.js';
import { macroContext } from './macro-actions.js';
import { abandonCollectivePlan, refreshCollectivePlan } from './collective-plan.js';
import { buildCollectiveReservations, assessReservationConflict } from './collective-reservations.js';
export function matchesTask(t, a) {
    return a.kind !== 'end-turn' && a.player === t.actor && (t.role !== 'recovery' || a.path.hasBall) && a.resource === t.resource && (t.actionKind === undefined || a.kind === t.actionKind) && (t.target === undefined || 'target' in a && a.target === t.target) && (t.destination === null || a.path.destination === t.destination);
}
export function reviseCollectivePlans(view, plans, actions, limit = 64) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid revision limit');
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const normal = macroContext(view) === 'normal';
    const direct = actions.filter(a => assessReservationConflict(view, a, []).status !== 'invalid');
    const revised = plans.map(p => {
        const r = refreshCollectivePlan(p, view);
        if (r.state !== 'active' || !normal)
            return r;
        const objective = r.plan.objective;
        if ((objective === 'score' || objective === 'protect' || objective === 'transfer' || objective === 'open-lane') && holder?.side !== view.side)
            return abandonCollectivePlan(r, 'possession-lost');
        if (objective === 'prevent-score' && holder?.side === view.side)
            return abandonCollectivePlan(r, 'possession-recovered');
        // A settled decision with no ready task cannot make progress on this plan.
        if (!r.tasks.some(t => t.state === 'ready'))
            return abandonCollectivePlan(r, 'no-ready-task');
        if (!r.plan.tasks.some(t => r.tasks.some(s => s.id === t.id && s.state === 'ready') && direct.some(a => matchesTask(t, a))))
            return abandonCollectivePlan(r, 'no-current-macro');
        return r;
    });
    const registry = buildCollectiveReservations(view, revised);
    // Alternative plans are not simultaneous commitments. Assess each against its own reservations.
    const scoring = direct.filter(a => a.kind === 'move' && a.path.hasBall && coords(a.path.destination)[0] === view.attackX);
    const candidates = [];
    for (const p of registry.plans)
        if (p.state === 'active')
            for (const t of p.plan.tasks) {
                if (!p.tasks.some(s => s.id === t.id && s.state === 'ready'))
                    continue;
                for (const a of direct)
                    if (matchesTask(t, a)) {
                        const reservation = assessReservationConflict(view, a, registry.reservations.filter(r => r.plan === p.plan.id), { plan: p.plan.id, task: t.id });
                        if (reservation.status !== 'invalid')
                            candidates.push({ plan: p.plan.id, task: t.id, action: a, reservation });
                    }
            }
    const selected = [], remaining = [...candidates], actors = new Set(), represented = new Set();
    while (selected.length < limit && remaining.length) {
        let i = remaining.findIndex(c => c.action.kind !== 'end-turn' && !actors.has(c.action.player) && !represented.has(c.plan));
        if (i < 0)
            i = remaining.findIndex(c => c.action.kind !== 'end-turn' && !actors.has(c.action.player));
        if (i < 0)
            i = remaining.findIndex(c => !represented.has(c.plan));
        if (i < 0)
            i = 0;
        const c = remaining.splice(i, 1)[0];
        selected.push(c);
        represented.add(c.plan);
        if (c.action.kind !== 'end-turn')
            actors.add(c.action.player);
    }
    return Object.freeze({ registry, direct: Object.freeze(direct), scoring: Object.freeze(scoring), coordinated: Object.freeze(selected), omitted: remaining.length, actorsSelected: actors.size });
}
// Apply only after the caller has chosen an action; no execution or mutation.
export function releasePreemptedPlans(plans, decision) {
    return Object.freeze(plans.map(p => decision.status === 'preempt' && decision.affectedPlans.includes(p.plan.id) ? abandonCollectivePlan(p, 'sporting-preemption') : p));
}
function depth(view) {
    const ball = view.ball;
    if (ball.kind !== 'held')
        return null;
    const p = view.players.find(q => q.id === ball.player);
    return p?.side === view.side && p.cell !== null ? 25 - Math.abs(view.attackX - coords(p.cell)[0]) : null;
}
export function startTurnObservation(view) {
    if (!view.match || macroContext(view) !== 'normal')
        throw new Error('Missing normal turn context');
    return Object.freeze({ side: view.side, half: view.match.half, turn: view.match.turns[view.side], eligibleActors: Object.freeze(view.players.filter(p => eligible(view, p)).map(p => p.id)), activatedActors: Object.freeze([]), usefulActors: Object.freeze([]), bestDepth: depth(view), withoutProgress: 0, interrupted: false });
}
export function observeActivation(previous, after, actor, useful) {
    if (previous.interrupted || after.side !== previous.side || after.match?.half !== previous.half || after.match?.turns[previous.side] !== previous.turn || after.turnover || after.closed || after.scorer !== null)
        return Object.freeze({ ...previous, interrupted: true });
    if (!previous.eligibleActors.includes(actor) || previous.activatedActors.includes(actor) || !after.players.some(p => p.id === actor && p.activated))
        return previous;
    const d = depth(after), advanced = d !== null && (previous.bestDepth === null || d > previous.bestDepth);
    return Object.freeze({ ...previous, activatedActors: Object.freeze([...previous.activatedActors, actor]), usefulActors: Object.freeze(useful ? [...previous.usefulActors, actor] : [...previous.usefulActors]), bestDepth: d === null ? previous.bestDepth : Math.max(previous.bestDepth ?? d, d), withoutProgress: d === null ? 0 : advanced ? 0 : previous.withoutProgress + 1 });
}
export function participation(o) {
    const n = o.eligibleActors.length;
    return Object.freeze({ eligible: n, activated: o.activatedActors.length, useful: o.usefulActors.length, ratio: n ? o.activatedActors.length / n : null, usefulRatio: n ? o.usefulActors.length / n : null, interrupted: o.interrupted, withoutProgress: o.withoutProgress });
}
