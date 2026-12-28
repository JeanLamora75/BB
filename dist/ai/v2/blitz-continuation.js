import { coords, SKILLS } from '../../index.js';
import { eligible, findPaths, zones } from '../paths.js';
export function blitzContinuation(view, budget) {
    const active = view.activation;
    const actor = active ? view.players.find(p => p.id === active.id) : undefined;
    const available = Boolean(active?.action === 'blitz' && view.blitzDone && !view.blocked && !view.closed && !view.landing && !view.bonus && !view.turnover && view.scorer === null && actor && actor.status === 'standing' && eligible(view, actor));
    const empty = { available: false, finishAllowed: false, remaining: null, paths: [], expanded: 0, truncated: false };
    if (!available || !actor || actor.cell === null)
        return Object.freeze(empty);
    const profile = actor.player.profile, remaining = Math.max(0, profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2) - actor.spent);
    const origin = actor.cell, held = view.ball.kind === 'held' && view.ball.player === actor.id;
    const goal = (at) => Math.abs(view.attackX - coords(at)[0]);
    const finishAllowed = true;
    if (remaining === 0 || held && goal(origin) === 0)
        return Object.freeze({ ...empty, available: true, finishAllowed, remaining });
    const search = findPaths(view, actor.id, budget, false, 'local');
    const enemy = view.side === 0 ? 1 : 0;
    const ball = view.ball;
    const holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player && p.side === view.side) : undefined;
    const distance = (a, b) => Math.max(Math.abs(coords(a)[0] - coords(b)[0]), Math.abs(coords(a)[1] - coords(b)[1]));
    const paths = search.paths.filter(p => p.steps.length > 0 && p.spent > actor.spent && p.spent - actor.spent <= remaining).map(p => {
        const roles = [];
        if (p.hasBall && goal(p.destination) === 0)
            roles.push('touchdown');
        if (!held && p.hasBall)
            roles.push('recover');
        if (p.hasBall && goal(p.destination) < goal(origin))
            roles.push('progress');
        if (zones(view, enemy, p.destination) < zones(view, enemy, origin))
            roles.push('escape-pressure');
        if (!p.hasBall) {
            roles.push('reposition');
            if (holder?.cell != null && holder.id !== actor.id && distance(p.destination, holder.cell) <= 2 && distance(p.destination, holder.cell) < distance(origin, holder.cell) && zones(view, enemy, p.destination) === 0)
                roles.push('protect-carrier');
        }
        return Object.freeze({ path: Object.freeze({ ...p, steps: Object.freeze(p.steps.map(s => Object.freeze({ ...s }))) }), additionalCost: p.spent - actor.spent, roles: Object.freeze(roles), conditional: true });
    });
    return Object.freeze({ available: true, finishAllowed, remaining, paths: Object.freeze(paths), expanded: search.expanded, truncated: search.exhausted });
}
