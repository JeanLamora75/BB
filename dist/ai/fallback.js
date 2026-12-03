import { eligible, findPaths, SearchBudget } from './paths.js';
import { evaluatePath } from './evaluation.js';
export const FALLBACK_CONFIG = Object.freeze({ version: 'fallback-v1', perPlayer: 16, maxPlayers: 16, maxDecisions: 32, maxExpanded: 8192 });
export function fallback(v, objectiveOnly = false) {
    const examined = [];
    let expanded = 0;
    let decision = { kind: 'end', value: 0 };
    if (v.blocked || v.turnover || v.activation || v.closed)
        return { decision, expanded, examined };
    const units = v.players.filter(p => eligible(v, p)).sort((a, b) => a.id - b.id);
    if (units.length > FALLBACK_CONFIG.maxPlayers)
        throw Error('Effectif secours hors limite');
    for (const p of units) {
        examined.push(p.id);
        const local = new SearchBudget(FALLBACK_CONFIG.perPlayer);
        const result = findPaths(v, p.id, local, true);
        expanded += result.expanded;
        for (const path of result.paths) {
            if (objectiveOnly && (!path.hasBall || v.ball.kind !== 'loose' || path.success < .5))
                continue;
            const value = evaluatePath(v, path).total;
            if (value > decision.value)
                decision = { kind: 'move', path, value };
        }
    }
    return { decision, expanded, examined };
}
