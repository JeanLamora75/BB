import { coords } from '../../index.js';
import { macroContext } from './macro-actions.js';
import { sportingFeatures } from './sporting-features.js';
import { macroResources } from './foul-macros.js';
export function combatContext(view, stocks = {}) {
    for (const pair of [stocks.rerolls, stocks.bribes])
        if (pair && (pair.length !== 2 || pair.some(n => !Number.isSafeInteger(n) || n < 0)))
            throw new RangeError('Invalid resource stock');
    const f = sportingFeatures(view), own = f.teams[view.side], enemy = view.side === 0 ? 1 : 0, other = f.teams[enemy];
    const margin = own.score === null || other.score === null ? null : own.score - other.score;
    const resources = macroResources(view, stocks.bribes);
    return Object.freeze({ phase: macroContext(view), side: view.side, enemy, half: f.half, margin, turnsRemaining: own.turnsRemaining, opponentTurnsRemaining: other.turnsRemaining,
        possession: own.possession, holder: f.holder, ballCell: f.ballCell, eligible: own.eligibleNow, numericalBalance: own.onField - other.onField,
        lastTurn: own.turnsRemaining === null ? null : own.turnsRemaining === 1,
        resources: Object.freeze({ ...resources, rerollStock: stocks.rerolls?.[view.side] ?? null, opponentRerollStock: stocks.rerolls?.[enemy] ?? null, opponentBribes: stocks.bribes?.[enemy] ?? null }) });
}
// Objective hints are not values or proof of tactical benefit.
export function combatObjectives(view, action) {
    if (action.kind === 'end-turn')
        return Object.freeze(['end-turn']);
    const roles = new Set();
    const ball = view.ball;
    const holderId = ball.kind === 'held' ? ball.player : null;
    const holder = view.players.find(p => p.id === holderId);
    if (action.path.hasBall && coords(action.path.destination)[0] === view.attackX)
        roles.add('score');
    if (ball.kind === 'loose' && action.path.hasBall)
        roles.add('recover');
    if (action.kind === 'block' || action.kind === 'blitz') {
        if (holder && holder.side !== view.side && action.target === holder.id)
            roles.add('attack-carrier');
        if (holder && holder.side === view.side && holder.cell !== null) {
            const target = view.players.find(p => p.id === action.target);
            if (target?.cell != null) {
                const [x, y] = coords(holder.cell), [u, v] = coords(target.cell);
                if (Math.max(Math.abs(x - u), Math.abs(y - v)) <= 2)
                    roles.add('protect-carrier');
                if (Math.abs(view.attackX - u) < Math.abs(view.attackX - x))
                    roles.add('open-lane');
            }
        }
        roles.add('attrition');
    }
    else if (action.kind === 'foul')
        roles.add('attrition');
    else if (action.kind === 'pass' || action.kind === 'handoff')
        roles.add('transfer');
    else {
        const entry = action.destination;
        if (entry?.support?.roles.includes('protect-carrier'))
            roles.add('protect-carrier');
        if (entry?.support?.roles.includes('clear-carrier-lane'))
            roles.add('open-lane');
        if (entry?.defense?.roles.includes('mark-receiver'))
            roles.add('cover-receiver');
        roles.add('reposition');
    }
    return Object.freeze([...roles]);
}
