import { coords, neighbors } from '../../index.js';
import { eligible, zones } from '../paths.js';
import { blockPlan } from '../../match/block.js';
import { blockPlayers } from '../block-evaluation.js';
import { historicalPassRange } from '../../match/pass.js';
import { projectOpponent } from './threat-map.js';
import { macroResources } from './foul-macros.js';
export function collectivePotential(view, snapshot = null, bribes) {
    const projected = projectOpponent(view);
    const holder = view.ball.kind === 'held' ? view.players.find(p => p.id === (view.ball.kind === 'held' ? view.ball.player : -1)) : undefined;
    const team = (side) => {
        const enemy = side === 0 ? 1 : 0, goal = side === view.side ? view.attackX : 25 - view.attackX;
        const board = side === view.side ? view : projected;
        const field = view.players.filter(p => p.side === side && p.cell !== null);
        const standing = field.filter(p => p.status === 'standing');
        const reach = snapshot ? (side === view.side ? snapshot.own : snapshot.threat.reach) : null;
        const mobility = reach?.players.map(p => {
            const actor = field.find(a => a.id === p.player);
            const cells = p.cells.filter(c => c.status === 'reachable' && c.at !== actor?.cell && c.paths.length);
            const reliable = cells.filter(c => c.paths.some(path => path.success === 1));
            return Object.freeze({ player: p.player, destinations: cells.length, certainDestinations: reliable.length,
                forwardDestinations: actor && actor.cell !== null ? cells.filter(c => Math.abs(goal - coords(c.at)[0]) < Math.abs(goal - coords(actor.cell)[0])).length : 0,
                unmarkedDestinations: cells.filter(c => zones(view, enemy, c.at) === 0).length, unknownCells: p.cells.filter(c => c.status === 'unknown').length });
        }) ?? null;
        const local = standing.map(p => {
            const [x, y] = coords(p.cell);
            const near = (q) => q.cell !== null && Math.max(Math.abs(coords(q.cell)[0] - x), Math.abs(coords(q.cell)[1] - y)) <= 2;
            const allies = standing.filter(q => q.id !== p.id && near(q)).length;
            const enemies = view.players.filter(q => q.side === enemy && q.status === 'standing' && near(q)).length;
            return Object.freeze({ player: p.id, allies, enemies, balance: 1 + allies - enemies });
        });
        const blocks = board && !board.blocked && !board.turnover && (!board.activation || board.activation.action === 'block') ? standing.flatMap(p => {
            const actor = board.players.find(q => q.id === p.id);
            if (!eligible(board, actor))
                return [];
            return board.players.filter(q => q.side === enemy && q.status === 'standing' && q.cell !== null && neighbors(p.cell).includes(q.cell)).map(q => {
                const plan = blockPlan(blockPlayers(board), p.id, q.id);
                return Object.freeze({ attacker: p.id, target: q.id, signedDice: plan.chooser === side ? plan.dice : -plan.dice });
            });
        }) : null;
        const from = holder?.side === side && holder.status === 'standing' ? holder.cell : null;
        const receivers = from === null ? [] : standing.filter(p => p.id !== holder?.id).map(p => {
            const raw = historicalPassRange(from, p.cell);
            const range = view.weather === 'blizzard' && (raw === 'long' || raw === 'bomb') ? null : raw;
            return Object.freeze({ player: p.id, depthGain: Math.abs(goal - coords(from)[0]) - Math.abs(goal - coords(p.cell)[0]), enemyZones: zones(view, enemy, p.cell), passRange: range, handoffAdjacent: neighbors(from).includes(p.cell) });
        });
        return Object.freeze({ side, horizon: side === view.side ? 'current-turn' : 'projected-next-turn', onField: field.length, standing: standing.length,
            numericalBalance: field.length - view.players.filter(p => p.side === enemy && p.cell !== null).length,
            mobility: mobility === null ? null : Object.freeze(mobility), mobilityCoverage: reach === null ? 'unavailable' : reach.truncated ? 'partial' : 'searched',
            local: Object.freeze(local), blocks: blocks === null ? null : Object.freeze(blocks), receivers: Object.freeze(receivers),
            resources: side === view.side ? macroResources(view, bribes) : null, bribes: bribes?.[side] ?? null,
            eligibleActors: board ? board.players.filter(p => eligible(board, p)).length : null });
    };
    return Object.freeze({ teams: Object.freeze([team(0), team(1)]) });
}
