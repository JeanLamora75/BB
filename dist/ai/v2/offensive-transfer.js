import { coords, SKILLS } from '../../index.js';
import { eligible, zones } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
import { terminalValid } from './macro-executor.js';
import { remainingCarrierTurns } from './offensive-progress.js';
export function receiverHorizon(distance, allowance, availableNow) {
    const remaining = remainingCarrierTurns(Math.max(0, distance - (availableNow ? allowance : 0)), allowance);
    return { futureTurns: remaining, canReachNow: distance === 0 || availableNow && distance <= allowance };
}
export function offensiveTransfers(view, actions, limit = 64) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid transfer limit');
    const intents = [];
    let rejected = 0;
    const future = view.match?.turnsPerHalf === undefined ? null : Math.max(0, view.match.turnsPerHalf - view.match.turns[view.side]);
    const distance = (at) => Math.abs(view.attackX - coords(at)[0]);
    const allowance = (p) => p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
    if (macroContext(view) === 'normal')
        for (const a of actions) {
            const sender = view.players.find(p => p.id === a.player), receiver = view.players.find(p => p.id === a.target);
            if (!sender || !receiver || receiver.cell === null || sender.side !== view.side || view.used.includes(a.kind) || a.player !== a.path.player || !validMacroPath(view, a.path, true) || !terminalValid(view, a, true)) {
                rejected++;
                continue;
            }
            const availableNow = eligible(view, receiver);
            const d = distance(receiver.cell), senderDistance = distance(a.path.destination);
            const horizon = receiverHorizon(d, allowance(receiver), availableNow);
            const groundHorizon = remainingCarrierTurns(senderDistance, allowance(sender));
            const roles = [];
            if (d === 0)
                roles.push('endzone-reception');
            if (horizon.canReachNow)
                roles.push('same-turn-scoring-potential');
            if (d < senderDistance)
                roles.push('forward-transfer');
            if (horizon.futureTurns !== null && groundHorizon !== null && horizon.futureTurns < groundHorizon)
                roles.push('shorter-horizon');
            if (future !== null && horizon.futureTurns !== null && horizon.futureTurns <= future && groundHorizon !== null && groundHorizon > future)
                roles.push('deadline-alternative');
            const projected = { ...view, players: view.players.map(p => p.id === sender.id ? { ...p, cell: a.path.destination, status: 'standing' } : p) };
            const receiverZones = zones(projected, view.side === 0 ? 1 : 0, receiver.cell);
            if (receiverZones === 0)
                roles.push('unmarked-receiver');
            intents.push(Object.freeze({ action: a, roles: Object.freeze(roles), availableNow, receiverDistance: d, senderDistance, groundHorizon, ...horizon, futureTurnsAvailable: future, receiverZones, movementSuccess: a.path.success, passThreshold: a.passThreshold, interceptors: a.interceptors, conditional: true }));
        }
    // Preserve different transfer types and receiver activation states before filling the cap.
    const selected = [];
    for (const role of ['endzone-reception', 'deadline-alternative', 'same-turn-scoring-potential', 'shorter-horizon', 'forward-transfer', 'unmarked-receiver']) {
        for (const kind of ['pass', 'handoff']) {
            const i = intents.find(x => x.action.kind === kind && x.roles.includes(role) && !selected.includes(x));
            if (i && selected.length < limit)
                selected.push(i);
        }
    }
    for (const available of [true, false])
        for (const kind of ['pass', 'handoff']) {
            const i = intents.find(x => x.availableNow === available && x.action.kind === kind && !selected.includes(x));
            if (i && selected.length < limit)
                selected.push(i);
        }
    for (const i of intents)
        if (selected.length < limit && !selected.includes(i))
            selected.push(i);
    return Object.freeze({ intents: Object.freeze(selected), diagnostics: Object.freeze({ rejected, omitted: intents.length - selected.length, searchTruncated: actions.some(a => a.searchTruncated), coverage: 'supplied-actions-only', calibrated: false }) });
}
