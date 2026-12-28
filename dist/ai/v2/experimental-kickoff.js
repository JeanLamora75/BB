import { coords, neighbors } from '../../index.js';
import { perfectDefence, quickSnap } from '../../match/kickoff-spatial.js';
const distance = (a, b) => Math.max(Math.abs(coords(a)[0] - coords(b)[0]), Math.abs(coords(a)[1] - coords(b)[1]));
export function experimentalQuickSnap(setup, receiver, landing) {
    if (landing === null)
        return [];
    let board = setup;
    const moves = [];
    const enemy = receiver === 0 ? 1 : 0;
    for (const p of [...setup[receiver]].sort((a, b) => distance(a.cell, landing) - distance(b.cell, landing) || a.id - b.id)) {
        const options = neighbors(p.cell).filter(at => !board.flat().some(q => q.cell === at) && !board[enemy].some(q => neighbors(q.cell).includes(at)) && distance(at, landing) < distance(p.cell, landing) && distance(at, landing) <= 2);
        options.sort((a, b) => distance(a, landing) - distance(b, landing) || a - b);
        if (options.length) {
            const move = { id: p.id, cell: options[0] };
            board = quickSnap(board, receiver, [move]);
            moves.push(move);
        }
    }
    quickSnap(setup, receiver, moves);
    return moves;
}
export function experimentalPerfectDefence(setup, kicker, physical, landing) {
    let best = setup[kicker].map(p => ({ ...p }));
    if (landing === null)
        return best;
    const receiver = kicker === 0 ? 1 : 0;
    const score = (placements) => setup[receiver].reduce((sum, p) => sum + Number(placements.some(q => neighbors(q.cell).includes(p.cell))) * (distance(p.cell, landing) <= 3 ? 3 : 1), 0);
    let value = score(best);
    for (const p of [...best]) {
        for (const at of neighbors(p.cell)) {
            if (best.some(q => q.cell === at) || setup[receiver].some(q => q.cell === at))
                continue;
            const candidate = best.map(q => q.id === p.id ? { ...q, cell: at } : q);
            if (score(candidate) <= value)
                continue;
            try {
                perfectDefence(setup, kicker, physical, candidate);
            }
            catch {
                continue;
            }
            best = candidate;
            value = score(best);
            break;
        }
    }
    return best;
}
