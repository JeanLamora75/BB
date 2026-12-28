import { coords, neighbors } from '../../index.js';
import { eligible } from '../paths.js';
import { carrierBlockOdds } from './defense.js';
import { projectOpponent } from './threat-map.js';
const max = (values) => values.length ? Math.max(...values) : null;
export function possessionPotential(view, snapshot = null) {
    const ball = view.ball;
    const holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const at = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    const projected = projectOpponent(view);
    const team = (side) => {
        const enemy = side === 0 ? 1 : 0;
        const board = side === view.side ? view : projected;
        const reach = snapshot ? (side === view.side ? snapshot.own : snapshot.threat.reach) : null;
        const standing = view.players.filter(p => p.side === side && p.status === 'standing' && p.cell !== null);
        const adjacent = at === null ? [] : standing.filter(p => p.id !== holder?.id && neighbors(at).includes(p.cell));
        const distances = at === null ? [] : standing.map(p => Math.max(Math.abs(coords(p.cell)[0] - coords(at)[0]), Math.abs(coords(p.cell)[1] - coords(at)[1])));
        const blocks = board && holder && holder.side === enemy && holder.status === 'standing' && holder.cell !== null && (!board.activation || board.activation.action === 'block') ?
            adjacent.filter(p => eligible(board, board.players.find(q => q.id === p.id))).map(p => {
                const odds = carrierBlockOdds(board, p, holder);
                return Object.freeze({ attacker: p.id, knockdownWithoutAttackerDown: odds.success, turnover: odds.turnover });
            }) : [];
        // Existing threat map covers the projected opponent only.
        const blitzAvailable = side !== view.side && snapshot?.threat.context === 'projected';
        const blitzes = blitzAvailable && holder?.side === enemy ? snapshot.threat.blitzes.filter(b => b.target === holder.id) : [];
        const recovery = ball.kind === 'loose' ? (reach?.players ?? []).flatMap(p => {
            const paths = p.cells.flatMap(c => c.paths.filter(path => path.hasBall));
            return paths.length ? [Object.freeze({ player: p.player, bestConditionalSuccess: Math.max(...paths.map(path => path.success)) })] : [];
        }) : [];
        return Object.freeze({ side, possession: holder ? holder.side === side ? 'own' : 'opponent' : ball.kind === 'held' ? 'unknown' : ball.kind,
            adjacentStanding: Object.freeze(adjacent.map(p => p.id).sort((a, b) => a - b)), nearestStandingDistance: distances.length ? Math.min(...distances) : null,
            directBlocks: Object.freeze(blocks), directBlockContext: board && !board.blocked && !board.turnover ? 'available' : 'unavailable', bestDirectKnockdown: max(blocks.map(b => b.knockdownWithoutAttackerDown)),
            blitzCoverage: !blitzAvailable ? 'unavailable' : snapshot.threat.truncated ? 'partial' : 'searched', blitzAttackers: Object.freeze([...new Set(blitzes.map(b => b.attacker))].sort((a, b) => a - b)), bestBlitzKnockdown: max(blitzes.map(b => b.knockdown)),
            recoveryCoverage: ball.kind !== 'loose' ? 'not-applicable' : !reach ? 'unavailable' : reach.truncated ? 'partial' : 'searched',
            recovery: Object.freeze(recovery), bestRecoveryRoute: max(recovery.map(r => r.bestConditionalSuccess)) });
    };
    return Object.freeze({ ballKind: ball.kind, ballCell: at, holder: holder?.id ?? null, holderSide: holder?.side ?? null, teams: Object.freeze([team(0), team(1)]) });
}
