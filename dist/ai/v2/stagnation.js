import { coords } from '../../index.js';
// One observation per ordinary turn. Caller owns match/drive lifecycle.
export function observeStagnation(previous, view) {
    if (view.bonus)
        return previous;
    if (!view.match || view.ball.kind !== 'held')
        return null;
    const id = view.ball.player;
    const carrier = view.players.find(p => p.id === id && p.side === view.side);
    if (!carrier || carrier.cell === null)
        return null;
    const half = view.match.half, side = view.side, turn = view.match.turns[side];
    const distance = Math.abs(coords(carrier.cell)[0] - view.attackX);
    if (!previous || previous.half !== half || previous.side !== side || turn < previous.turn || turn > previous.turn + 1)
        return { half, side, turn, distance, stalledTurns: 0 };
    if (turn === previous.turn)
        return previous;
    return { half, side, turn, distance, stalledTurns: distance < previous.distance ? 0 : previous.stalledTurns + 1 };
}
export function stagnationLevel(memory) {
    const n = memory?.stalledTurns ?? 0;
    return n >= 3 ? 'critical' : n === 2 ? 'persistent' : n === 1 ? 'warning' : 'normal';
}
