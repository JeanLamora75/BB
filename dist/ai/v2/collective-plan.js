import { CELLS } from '../../index.js';
import { eligible } from '../paths.js';
import { macroContext } from './macro-actions.js';
const validCell = (n) => Number.isInteger(n) && n >= 0 && n < CELLS;
export function createCollectivePlan(plan) {
    if (!plan.id || !Number.isSafeInteger(plan.turn) || plan.turn < 1 || ![1, 2].includes(plan.half) || ![0, 1].includes(plan.side) || !plan.tasks.length)
        throw new Error('Invalid collective plan');
    const ids = new Set(), actors = new Set();
    for (const t of plan.tasks) {
        if (!t.id || ids.has(t.id) || !Number.isSafeInteger(t.actor) || t.actor < 0 || actors.has(t.actor) || t.destination !== null && !validCell(t.destination))
            throw new Error('Invalid collective task');
        ids.add(t.id);
        actors.add(t.actor);
        for (const c of t.conditions)
            if ('cell' in c && !validCell(c.cell))
                throw new Error('Invalid task condition cell');
    }
    if (!actors.has(plan.primary))
        throw new Error('Missing primary actor');
    const visited = new Set(), visiting = new Set();
    const visit = (id) => {
        if (visiting.has(id))
            throw new Error('Cyclic task dependencies');
        if (visited.has(id))
            return;
        const task = plan.tasks.find(t => t.id === id);
        if (!task)
            throw new Error('Unknown task dependency');
        visiting.add(id);
        for (const dep of task.dependsOn)
            visit(dep);
        visiting.delete(id);
        visited.add(id);
    };
    for (const id of ids)
        visit(id);
    const copy = Object.freeze({ ...plan, tasks: Object.freeze(plan.tasks.map(t => Object.freeze({ ...t, dependsOn: Object.freeze([...t.dependsOn]), conditions: Object.freeze(t.conditions.map(c => Object.freeze({ ...c }))) }))) });
    return Object.freeze({ plan: copy, tasks: Object.freeze(copy.tasks.map(t => Object.freeze({ id: t.id, state: 'pending', reason: null }))), state: 'active', reason: null });
}
export function conditionMet(view, c) {
    switch (c.kind) {
        case 'actor-at': return view.players.some(p => p.id === c.player && p.cell === c.cell);
        case 'cell-free': return !view.players.some(p => p.cell === c.cell);
        case 'ball-held': return view.ball.kind === 'held' && view.ball.player === c.player;
        case 'ball-loose': return view.ball.kind === 'loose';
        case 'resource-available': return !view.used.includes(c.resource);
        case 'actor-eligible': return view.players.some(p => p.id === c.player && eligible(view, p));
    }
}
const terminal = (s) => s === 'completed' || s === 'failed' || s === 'cancelled';
export function refreshCollectivePlan(progress, view) {
    if (progress.state !== 'active')
        return progress;
    const p = progress.plan;
    const context = macroContext(view);
    const expired = view.side !== p.side || view.match?.half !== p.half || view.match?.turns[p.side] !== p.turn || view.turnover || view.closed || view.scorer !== null || view.bonus || view.landing;
    if (expired)
        return abandonCollectivePlan(progress, 'turn-or-phase-changed');
    if (context !== 'normal')
        return Object.freeze({ ...progress, tasks: Object.freeze(progress.tasks.map(t => terminal(t.state) ? t : Object.freeze({ ...t, state: 'pending', reason: 'resolution-pending' }))) });
    let tasks = progress.tasks.map(t => {
        if (terminal(t.state))
            return t;
        const spec = p.tasks.find(s => s.id === t.id);
        const actor = view.players.find(q => q.id === spec.actor);
        if (!actor || !eligible(view, actor) || spec.resource !== null && view.used.includes(spec.resource))
            return Object.freeze({ ...t, state: 'cancelled', reason: 'actor-or-resource-unavailable' });
        return Object.freeze({ ...t, state: 'pending', reason: null });
    });
    // Propagate failed dependencies to a fixed point regardless of input order.
    for (let i = 0; i < tasks.length; i++)
        tasks = tasks.map(t => {
            if (terminal(t.state))
                return t;
            const spec = p.tasks.find(s => s.id === t.id);
            return spec.dependsOn.some(id => tasks.some(d => d.id === id && (d.state === 'failed' || d.state === 'cancelled'))) ? Object.freeze({ ...t, state: 'cancelled', reason: 'dependency-failed' }) : t;
        });
    tasks = tasks.map(t => {
        if (terminal(t.state))
            return t;
        const spec = p.tasks.find(s => s.id === t.id);
        const ready = spec.dependsOn.every(id => tasks.some(d => d.id === id && d.state === 'completed')) && spec.conditions.every(c => conditionMet(view, c));
        return Object.freeze({ ...t, state: ready ? 'ready' : 'pending', reason: ready ? null : 'waiting-for-conditions' });
    });
    return finalize(progress, tasks);
}
function finalize(progress, tasks) {
    const all = tasks.every(t => terminal(t.state)), success = tasks.every(t => t.state === 'completed');
    return Object.freeze({ ...progress, tasks: Object.freeze([...tasks]), state: all ? (success ? 'completed' : 'abandoned') : 'active', reason: all && !success ? 'tasks-incomplete' : null });
}
export function abandonCollectivePlan(progress, reason) {
    if (progress.state !== 'active')
        return progress;
    return Object.freeze({ ...progress, state: 'abandoned', reason, tasks: Object.freeze(progress.tasks.map(t => terminal(t.state) ? t : Object.freeze({ ...t, state: 'cancelled', reason }))) });
}
// Caller supplies observed task success, not merely a successful dice roll.
export function recordCollectiveTask(progress, id, action, success) {
    const spec = progress.plan.tasks.find(t => t.id === id), current = progress.tasks.find(t => t.id === id);
    if (progress.state !== 'active' || !spec || current?.state !== 'ready' || action.kind === 'end-turn' || action.player !== spec.actor || spec.role === 'recovery' && !action.path.hasBall || action.resource !== spec.resource || spec.actionKind !== undefined && action.kind !== spec.actionKind || spec.target !== undefined && (!('target' in action) || action.target !== spec.target) || spec.destination !== null && action.path.destination !== spec.destination)
        throw new Error('Action does not match ready task');
    return finalize(progress, progress.tasks.map(t => t.id === id ? Object.freeze({ ...t, state: success ? 'completed' : 'failed', reason: success ? null : 'objective-not-achieved' }) : t));
}
