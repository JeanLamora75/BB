import { sportingFeatures } from './sporting-features.js';
import { scoringPotential } from './scoring-potential.js';
export function offensiveContext(view, driveId, snapshot = null) {
    if (!driveId)
        throw new Error('Drive identity required');
    const f = sportingFeatures(view, snapshot), t = f.teams[view.side];
    const s = scoringPotential(view, snapshot).teams[view.side];
    const observation = view.match && t.possession === 'own' && t.ballDistanceToGoal !== null && !view.closed && view.scorer === null && !view.bonus && !view.landing && !view.blocked && !view.turnover && view.activation === null ?
        Object.freeze({ driveId, side: view.side, half: view.match.half, turn: view.match.turns[view.side], distance: t.ballDistanceToGoal, routeDistance: s.coverage === 'searched' ? s.bestRemainingDistance : null, scoreRoute: s.coverage === 'searched' ? s.bestScoreRoute : null }) : null;
    return Object.freeze({ observation, possession: t.possession, turnsRemaining: t.turnsRemaining, carrierHorizon: s.carrierHorizon, withinRemainingTurns: s.withinRemainingTurns, coverage: s.coverage, urgent: t.turnsRemaining !== null && (t.turnsRemaining <= 2 || s.withinRemainingTurns === false) });
}
// Call only on real, settled observations. Null explicitly resets possession history.
export function observeOffense(previous, o) {
    if (!o)
        return null;
    if (!previous || previous.last.driveId !== o.driveId || previous.last.side !== o.side || previous.last.half !== o.half)
        return Object.freeze({ last: o, bestDistance: o.distance, bestRouteDistance: o.routeDistance, bestScoreRoute: o.scoreRoute, stagnantTurns: 0, observedTurns: 1, turnImproved: false });
    if (o.turn < previous.last.turn)
        throw new Error('Out of order offensive observation');
    const newTurn = o.turn > previous.last.turn;
    // Missing turns are not evidence of stagnation.
    const consecutive = o.turn === previous.last.turn + 1;
    const progress = o.distance < previous.bestDistance;
    const routeImproved = o.routeDistance !== null && previous.bestRouteDistance !== null && o.routeDistance < previous.bestRouteDistance;
    const scoreImproved = o.scoreRoute !== null && previous.bestScoreRoute !== null && o.scoreRoute > previous.bestScoreRoute + 1e-9;
    const improved = progress || routeImproved || scoreImproved;
    const minKnown = (a, b) => a === null ? b : b === null ? a : Math.min(a, b);
    const maxKnown = (a, b) => a === null ? b : b === null ? a : Math.max(a, b);
    return Object.freeze({ ...(previous.intentTurn !== undefined && o.turn - previous.intentTurn <= 1 ? { intentTurn: previous.intentTurn, ...(previous.intent === undefined ? {} : { intent: previous.intent }) } : {}), last: o, bestDistance: Math.min(previous.bestDistance, o.distance), bestRouteDistance: minKnown(previous.bestRouteDistance, o.routeDistance), bestScoreRoute: maxKnown(previous.bestScoreRoute, o.scoreRoute), stagnantTurns: improved ? 0 : newTurn ? (consecutive && !previous.turnImproved ? previous.stagnantTurns + 1 : 0) : previous.stagnantTurns, observedTurns: previous.observedTurns + Number(newTurn), turnImproved: improved || (!newTurn && previous.turnImproved) });
}
export function offensiveSearchPressure(memory) {
    return !memory || memory.stagnantTurns < 2 ? 'normal' : memory.stagnantTurns < 4 ? 'broaden' : 'urgent-broaden';
}
