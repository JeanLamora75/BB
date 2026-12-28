import { coords, SKILLS } from '../../index.js';
import { sportingFeatures } from './sporting-features.js';
import { buildCorridorMap } from './corridor-map.js';
export function scoringPotential(view, snapshot = null) {
    const features = sportingFeatures(view, snapshot);
    const team = (side) => {
        const f = features.teams[side], reach = snapshot ? (side === view.side ? snapshot.own : snapshot.threat.reach) : null;
        const holder = view.players.find(p => p.id === features.holder && p.side === side && p.cell !== null);
        const allowance = (p) => p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
        const horizon = (distance, first, later) => distance <= first ? 1 : 1 + Math.ceil((distance - first) / later);
        const carrierDistance = holder ? f.ballDistanceToGoal : null;
        const firstAllowance = holder ? Math.max(0, allowance(holder) - (holder.status === 'prone' ? 3 : holder.status === 'stunned' ? allowance(holder) : 0) - (side === view.side && view.activation?.id === holder.id ? holder.spent : 0)) : 0;
        const carrierHorizon = holder && carrierDistance !== null ? horizon(carrierDistance, side === view.side && (view.turnover || view.blocked || (view.activation ? view.activation.id !== holder.id : holder.activated)) ? 0 : firstAllowance, allowance(holder)) : null;
        const scoringPaths = (reach?.players ?? []).flatMap(p => p.cells.filter(c => coords(c.at)[0] === f.goal).flatMap(c => c.paths.filter(path => path.hasBall)));
        const bestScoreRoute = scoringPaths.length ? Math.max(...scoringPaths.map(p => p.success)) : null;
        const carrierPaths = holder ? (reach?.players.find(p => p.player === holder.id)?.cells.flatMap(c => c.paths.filter(p => p.hasBall)) ?? []) : [];
        const bestRemainingDistance = carrierDistance === null ? null : Math.min(carrierDistance, ...carrierPaths.map(p => Math.abs(f.goal - coords(p.destination)[0])));
        const corridor = holder && snapshot ? buildCorridorMap({ players: view.players, side, attackX: f.goal }, holder.cell, reach, snapshot.control) : null;
        const openGoalDistance = corridor ? Math.min(...corridor.cells.filter(c => c.connected).map(c => Math.abs(f.goal - coords(c.at)[0]))) : null;
        const receivers = view.players.filter(p => p.side === side && p.id !== holder?.id && p.cell !== null && p.status === 'standing').map(p => {
            const distance = Math.abs(f.goal - coords(p.cell)[0]);
            return Object.freeze({ player: p.id, distance, theoreticalTurnsAfterReception: horizon(distance, allowance(p), allowance(p)), enemyZones: snapshot?.geometry.cells[p.cell]?.zones[side === 0 ? 1 : 0].length ?? null });
        }).sort((a, b) => a.player - b.player);
        return Object.freeze({ side, horizon: f.reachHorizon, carrierDistance, carrierHorizon, withinRemainingTurns: carrierHorizon === null || f.turnsRemaining === null ? null : carrierHorizon <= f.turnsRemaining, bestScoreRoute, scoringRouteCount: scoringPaths.length, bestRemainingDistance, openGoalDistance, receivers: Object.freeze(receivers), coverage: reach === null ? 'unavailable' : reach.truncated ? 'partial' : 'searched' });
    };
    return Object.freeze({ teams: Object.freeze([team(0), team(1)]) });
}
