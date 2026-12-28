import { macroContext, validMacroPath } from './macro-actions.js';
import { executeMacro } from './macro-executor.js';
import { exploreProjection } from './projection-search.js';
export function projectMovement(source, action, limits, match) {
    const initial = source.tacticalView();
    if (action.kind !== 'move' || macroContext(initial) !== 'normal' || action.player !== action.path.player || !validMacroPath(initial, action.path))
        throw new Error('Invalid movement projection candidate');
    const context = match ? structuredClone(match) : undefined;
    return exploreProjection(source, fork => {
        const execution = executeMacro(fork, action, context);
        const view = fork.tacticalView();
        // Incomplete execution is not a successful successor for evaluation.
        const settled = execution.reason !== 'blocked' && execution.reason !== 'invalidated' && view.activation === null && (!view.blocked || view.scorer !== null || view.closed);
        return Object.freeze({ execution: Object.freeze({ ...execution }), view, rerolls: Object.freeze([...fork.rerolls]), bribes: Object.freeze([...fork.bribes]), settled, events: fork.events(), matchContext: context ? structuredClone(context) : null });
    }, limits);
}
