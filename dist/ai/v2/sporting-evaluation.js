import { sportingFeatures } from './sporting-features.js';
import { scoringPotential } from './scoring-potential.js';
import { possessionPotential } from './possession-potential.js';
import { collectivePotential } from './collective-potential.js';
export const PROVISIONAL_SPORTING_WEIGHTS = Object.freeze({ carrier: 0.65, recovery: 0.25, receiver: 0.20, exposure: 0.35, localSupport: 0.10, openCorridor: 0.20 });
const clamp = (x) => Math.max(0, Math.min(1, x));
export function evaluateSportingState(view, snapshot, options) {
    const f = sportingFeatures(view, snapshot), s = scoringPotential(view, snapshot), p = possessionPotential(view, snapshot), c = collectivePotential(view, snapshot, options.bribes);
    const w = PROVISIONAL_SPORTING_WEIGHTS;
    const team = (side) => {
        const enemy = side === 0 ? 1 : 0;
        const a = s.teams[side], b = p.teams[side], op = p.teams[enemy], g = c.teams[side], t = f.teams[side];
        const time = t.turnsRemaining;
        const horizon = a.carrierHorizon;
        const feasible = time === null || time > 0 && (horizon === null || horizon <= time);
        const carrier = b.possession === 'own' && horizon !== null && feasible ? w.carrier / horizon : 0;
        const corridor = carrier > 0 && a.carrierDistance !== null && a.carrierDistance > 0 && a.openGoalDistance !== null ? w.openCorridor * clamp((a.carrierDistance - a.openGoalDistance) / a.carrierDistance) : 0;
        const support = carrier > 0 ? w.localSupport * clamp((g.local.find(q => q.player === f.holder)?.balance ?? 0) / 3) : 0;
        const receiver = b.possession === 'own' && time !== 0 ? Math.max(0, ...g.receivers.filter(r => r.enemyZones === 0 && r.depthGain > 0 && ((r.passRange !== null && g.resources?.pass !== false) || (r.handoffAdjacent && g.resources?.handoff !== false))).map(r => {
            const target = a.receivers.find(q => q.player === r.player);
            return target && (time === null || target.theoreticalTurnsAfterReception <= time) ? (w.carrier - w.receiver) / target.theoreticalTurnsAfterReception : 0;
        })) : 0;
        const recovery = b.possession === 'loose' && time !== 0 ? w.recovery * (b.bestRecoveryRoute ?? 0) : 0;
        const exposure = b.possession === 'own' ? Math.max(op.bestDirectKnockdown ?? 0, op.bestBlitzKnockdown ?? 0) : 0;
        const positional = clamp(Math.max(carrier + corridor + support, receiver) * (1 - w.exposure * exposure) + recovery);
        // A found scoring route is an alternative, not an additive bonus.
        const immediate = time === 0 ? 0 : a.bestScoreRoute ?? 0;
        const potential = Math.max(positional, immediate);
        return Object.freeze({ side, potential, carrier, corridor, support, receiver, recovery, exposure, immediate, coverage: Object.freeze({ scoring: a.coverage, recovery: b.recoveryCoverage, opponentBlitz: op.blitzCoverage, mobility: g.mobilityCoverage, timeKnown: time !== null }) });
    };
    const teams = Object.freeze([team(0), team(1)]);
    const own = options.reference, enemy = own === 0 ? 1 : 0;
    const knownScore = f.teams[0].score !== null && f.teams[1].score !== null;
    const margin = knownScore ? f.teams[own].score - f.teams[enemy].score : null;
    const driveTD = f.scorer === null ? 0 : f.scorer === own ? 1 : -1;
    // Caller must specify whether the supplied scoreboard already includes a
    // completed drive TD; otherwise absolute value is deliberately unknown.
    const scoreAmbiguous = f.scorer !== null && options.scoreIncludesDriveTouchdown === undefined;
    const acquired = margin === null || scoreAmbiguous ? null : margin + (options.scoreIncludesDriveTouchdown === false ? driveTD : 0);
    const future = options.matchTerminal || f.scorer !== null || f.driveClosed ? 0 : teams[own].potential - teams[enemy].potential;
    return Object.freeze({ reference: own, value: acquired === null ? null : acquired + future, scoreMargin: margin, acquired, future, teams, scoreAmbiguous, matchTerminal: options.matchTerminal ?? false, driveTerminal: f.scorer !== null || f.driveClosed, calibrated: false, features: f, scoring: s, possession: p, collective: c });
}
