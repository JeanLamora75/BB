import { coords, SKILLS } from '../../index.js';
import { zones } from '../paths.js';
import { macroContext } from './macro-actions.js';
import { analyzeGlobalThreat } from './defense.js';
import { sportingFeatures } from './sporting-features.js';
import { historicalPassRange } from '../../match/pass.js';
export function defensiveDeadline(distance, allowance, turns) {
    const horizon = distance === 0 ? 0 : allowance > 0 ? Math.ceil(distance / allowance) : null;
    const urgency = turns === 0 ? 'expired' : horizon === null || turns === null ? 'unknown' : horizon > turns ? 'beyond-horizon' : horizon <= 1 ? 'immediate' : 'within-half';
    return Object.freeze({ horizon, urgency });
}
export function defensiveContext(view, snapshot = null) {
    const f = sportingFeatures(view, snapshot), enemy = view.side === 0 ? 1 : 0, own = f.teams[view.side], opponent = f.teams[enemy];
    const possession = own.possession, normal = macroContext(view) === 'normal';
    const turns = opponent.turnsRemaining;
    const margin = own.score === null || opponent.score === null ? null : own.score - opponent.score;
    const map = normal && possession === 'opponent' ? analyzeGlobalThreat(view) : null;
    const reach = snapshot?.threat.reach ?? null;
    // Existing projection defaults to eight turns when the clock is absent.
    // Do not interpret that projection as evidence when the actual limit is unknown.
    const usable = normal && turns !== null && turns > 0 && snapshot?.threat.context === 'projected' && reach !== null;
    const coverage = !usable ? 'unavailable' : reach.truncated ? 'partial' : 'searched';
    const holder = view.players.find(p => p.id === f.holder && p.side === enemy);
    const allowance = (p) => p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
    const goal = opponent.goal;
    const carrier = map && holder && holder.cell !== null ? (() => {
        const distance = Math.abs(coords(holder.cell)[0] - goal);
        const first = Math.max(0, allowance(holder) - (holder.status === 'prone' ? 3 : holder.status === 'stunned' ? allowance(holder) : 0));
        const later = allowance(holder);
        const horizon = distance === 0 ? 0 : distance <= first ? 1 : later > 0 ? 1 + Math.ceil((distance - first) / later) : null;
        const routes = usable ? reach.players.find(p => p.player === holder.id)?.cells.flatMap(c => c.paths.filter(p => p.hasBall && coords(p.destination)[0] === goal)) ?? [] : [];
        return Object.freeze({ player: holder.id, cell: holder.cell, distance, horizon, deadline: turns === null || horizon === null ? null : horizon <= turns, immediateGeometry: turns !== 0 && horizon !== null && horizon <= 1, bestConditionalScoreRoute: routes.length ? Math.max(...routes.map(p => p.success)) : null, coverage, pressure: zones(view, view.side, holder.cell) });
    })() : null;
    const receivers = (map?.receivers ?? []).map(r => {
        const range = historicalPassRange(map.carrier.carrierCell, r.cell);
        const passPossible = range !== null && !(view.weather === 'blizzard' && (range === 'long' || range === 'bomb'));
        return Object.freeze({ ...r, deadline: defensiveDeadline(r.distance, r.reach, turns), passRange: passPossible ? range : null, marking: zones(view, view.side, r.cell), conditional: true });
    });
    const lanes = (map?.lanes ?? []).map(l => Object.freeze({ ...l, critical: turns !== 0 && l.distance <= Math.max(1, carrier?.distance ?? 0) / 2, defenders: snapshot?.geometry.cells[l.cell]?.zones[view.side] ?? null }));
    return Object.freeze({ normal, possession, side: view.side, enemy, half: f.half, scoreMargin: margin, opponentTurnsRemaining: turns, protectLead: margin !== null && margin > 0 && turns !== null && turns <= 2, carrier, receivers: Object.freeze(receivers), lanes: Object.freeze(lanes), coverage, urgent: !!carrier && (carrier.immediateGeometry || carrier.bestConditionalScoreRoute !== null) || receivers.some(r => r.passRange !== null && r.deadline.urgency === 'immediate'), conditional: true });
}
