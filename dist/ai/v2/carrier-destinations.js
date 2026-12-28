import { coords, neighbors } from '../../index.js';
// Labels are overlapping generation hints, not a utility score. The
// reliability threshold is provisional; no candidate is discarded by it.
export function classifyCarrierDestinations(view, set, snapshot, reliableThreshold = 0.9) {
    if (!Number.isFinite(reliableThreshold) || reliableThreshold < 0 || reliableThreshold > 1)
        throw new Error('Invalid reliability threshold');
    const enemy = view.side === 0 ? 1 : 0;
    const out = [];
    for (const candidate of set.candidates) {
        if (!candidate.path.hasBall)
            continue;
        const actor = view.players.find(p => p.id === candidate.player && p.side === view.side);
        if (!actor || actor.cell === null)
            continue;
        const origin = actor.cell, at = candidate.at;
        const originZones = snapshot.geometry.cells[origin].zones[enemy].length;
        const destination = snapshot.control.cells[at];
        const destinationZones = destination.influence[enemy].length;
        const roles = [];
        if (candidate.roles.includes('touchdown'))
            roles.push('score');
        if (candidate.roles.includes('recover-ball'))
            roles.push('recover');
        if (candidate.progress > 0)
            roles.push(candidate.path.success >= reliableThreshold ? 'reliable-progress' : 'ambitious-progress');
        if (destinationZones < originZones)
            roles.push('escape');
        if (coords(origin)[1] !== coords(at)[1])
            roles.push('flank');
        if (candidate.progress < 0)
            roles.push('retreat');
        if (!roles.includes('score'))
            roles.push('prepare');
        const nearbyProtectors = Object.freeze(view.players.filter(p => p.id !== actor.id && p.side === view.side && p.status === 'standing' && p.cell !== null && neighbors(at).includes(p.cell)).map(p => p.id).sort((a, b) => a - b));
        out.push(Object.freeze({ candidate, roles: Object.freeze(roles), goalDistance: Math.abs(view.attackX - coords(at)[0]), originZones, destinationZones, nearbyProtectors,
            opponentArrivalActors: Object.freeze(destination.arrivals[enemy].map(a => a.player)), opponentArrivalUnknown: destination.unknown[enemy],
            opponentCoverageIncomplete: !snapshot.control.reachAvailable[enemy] || snapshot.control.reachTruncated[enemy] }));
    }
    return Object.freeze(out);
}
