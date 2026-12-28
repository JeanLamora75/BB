import { coords } from '../index.js';
export function tacticalReport(result) {
    const replay = result.replay, frames = replay.j2.frames;
    const players = replay.metadata.teams.flatMap((t, side) => t.players.map((_, i) => ({ id: side * 16 + i, side, fieldHalves: [false, false], actions: [0, 0], moves: [0, 0], carrierProgress: [0, 0], carrierMoves: [0, 0], closestToGoal: null })));
    const byId = new Map(players.map(p => [p.id, p]));
    const halves = [1, 2].map(half => ({ half, pickupAttempts: 0, pickupRerolls: 0, pickups: 0, catches: 0, touchbacks: 0, firstPickup: null, firstPossession: null, turnStarts: [0, 0], looseTurnStarts: 0, unknownTurnStarts: 0 }));
    let half = 1, turns = [0, 0];
    for (const e of result.events) {
        const d = e.data;
        if (e.type === 'half-start' && (d.half === 1 || d.half === 2)) {
            half = d.half;
            turns = [0, 0];
        }
        const h = halves[half - 1], p = typeof d.player === 'number' ? byId.get(d.player) : undefined;
        if (e.type === 'turn-start') {
            if (d.side === 0 || d.side === 1)
                turns[d.side] = turns[d.side] + 1;
            if (d.possessionObserved !== true)
                h.unknownTurnStarts++;
            else if (d.possessionSide === 0 || d.possessionSide === 1)
                h.turnStarts[d.possessionSide] = h.turnStarts[d.possessionSide] + 1;
            else if (d.possessionSide === null)
                h.looseTurnStarts++;
            else
                h.unknownTurnStarts++;
        }
        if (e.type === 'action-start' && p)
            p.actions[half - 1] = p.actions[half - 1] + 1;
        if (e.type === 'move' && p)
            p.moves[half - 1] = p.moves[half - 1] + 1;
        if (e.type === 'dice-roll' && d.check === 'pickup')
            h.pickupAttempts++;
        if (e.type === 'dice-reroll' && d.check === 'pickup')
            h.pickupRerolls++;
        if (e.type === 'pickup') {
            h.pickups++;
            if (p && !h.firstPickup)
                h.firstPickup = { side: p.side, turn: turns[p.side], seq: e.seq };
        }
        // A regulatory touchdown proves the carrier reached the goal, even if the drive closed before the next observation.
        if (e.type === 'touchdown' && p)
            p.closestToGoal = 0;
        if (e.type === 'catch')
            h.catches++;
        if (e.type === 'touchback')
            h.touchbacks++;
    }
    // A committed movement is identified by its unique journal sequence, not by the number of replay frames.
    // Only the move actor holding the ball in the corresponding observation is counted.
    const countedMoves = new Set();
    for (const f of frames) {
        const s = f.state, v = s.drive?.view, h = halves[s.half - 1];
        if (!v || !h || v.closed)
            continue;
        for (const q of v.players) {
            const p = byId.get(q.id);
            if (p && q.cell !== null)
                p.fieldHalves[s.half - 1] = true;
        }
        if (v.ball.kind !== 'held')
            continue;
        const q = v.players.find(p => p.id === (v.ball.kind === 'held' ? v.ball.player : -1));
        if (!q || q.cell === null)
            continue;
        const p = byId.get(q.id);
        if (!p)
            continue;
        const attack = q.side === v.side ? v.attackX : 25 - v.attackX, distance = Math.abs(coords(q.cell)[0] - attack);
        if (!h.firstPossession)
            h.firstPossession = { side: q.side, turn: s.turns[q.side] ?? 0, operation: f.operation };
        p.closestToGoal = p.closestToGoal === null ? distance : Math.min(p.closestToGoal, distance);
        if (f.operation === 'move-committed') {
            const event = result.events[f.eventCount - 1];
            if (event?.type === 'move' && event.data.player === q.id && typeof event.data.from === 'number' && typeof event.data.to === 'number' && event.data.to === q.cell && !countedMoves.has(event.seq)) {
                countedMoves.add(event.seq);
                p.carrierProgress[s.half - 1] = p.carrierProgress[s.half - 1] + Math.abs(coords(event.data.from)[0] - attack) - distance;
                p.carrierMoves[s.half - 1] = p.carrierMoves[s.half - 1] + 1;
            }
        }
    }
    const turnEnds = result.aiDiagnostics.map(t => ({ half: t.half, side: t.side, turn: t.turnCounters[t.side] ?? 0, bonus: t.bonus, reason: t.reason, actions: t.actions, expanded: t.expanded, fallbackExpanded: t.fallbackExpanded, budgetExhausted: t.budgetExhausted, finalDecision: t.decisions.at(-1)?.selected ?? null }));
    return { schema: 'bb-tactical-report-v1', players: players.map(p => ({ ...p, inactiveHalves: p.fieldHalves.map((on, i) => on && p.actions[i] === 0) })), halves, turnEnds, limitations: ['Participation : actions déclarées, joueurs observés sur terrain distingués des réserves.', 'Possession : échantillons de débuts de tours, non durée. Premier porteur observé, non nécessairement premier ramassage.', 'Progression : événements move uniques, attribués au joueur portant le ballon lors du déplacement ; poussées, transferts et ramassages postérieurs au déplacement exclus.', 'Touchbacks : attributions déclarées, y compris conventions non debout.', 'Aucun ramassage ne signifie pas nécessairement absence de possession.'] };
}
