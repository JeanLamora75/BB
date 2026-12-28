import { coords } from '../../index.js';
import { eligible } from '../paths.js';
const pair = (a, b) => Object.freeze([a, b]);
export function sportingFeatures(view, snapshot = null) {
    const ball = view.ball;
    const holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const ballCell = ball.kind === 'held' ? holder?.cell ?? null : ball.kind === 'loose' || ball.kind === 'airborne' ? ball.cell : null;
    const match = view.match;
    const team = (side) => {
        const enemy = side === 0 ? 1 : 0;
        const goal = side === view.side ? view.attackX : 25 - view.attackX;
        const players = view.players.filter(p => p.side === side);
        const field = players.filter(p => p.cell !== null);
        const standing = field.filter(p => p.status === 'standing');
        const reach = snapshot ? (side === view.side ? snapshot.own : snapshot.threat.reach) : null;
        return Object.freeze({ side, goal, score: match?.score[side] ?? null, turnsPlayed: match?.turns[side] ?? null,
            turnsRemaining: match?.turnsPerHalf === undefined ? null : Math.max(0, match.turnsPerHalf - match.turns[side] + (side === view.side && !view.turnover && !view.closed && view.scorer === null ? 1 : 0)),
            onField: field.length, standing: standing.length, prone: field.filter(p => p.status === 'prone').length, stunned: field.filter(p => p.status === 'stunned').length,
            eligibleNow: side === view.side ? field.filter(p => eligible(view, p)).length : null,
            teamRerollAvailable: side === view.side ? view.teamRerollAvailable : null,
            ballDistanceToGoal: ballCell === null ? null : Math.abs(goal - coords(ballCell)[0]),
            possession: holder ? holder.side === side ? 'own' : 'opponent' : ball.kind === 'held' ? 'unknown' : ball.kind,
            reachAvailable: reach !== null, reachTruncated: reach?.truncated ?? null,
            reachHorizon: side === view.side ? 'current-turn' : 'projected-next-turn',
            players: Object.freeze(field.map(p => Object.freeze({ id: p.id, status: p.status, goalDistance: Math.abs(goal - coords(p.cell)[0]), ma: p.player.profile.ma,
                enemyZones: snapshot?.geometry.cells[p.cell]?.zones[enemy].length ?? null,
                ballDistance: ballCell === null ? null : Math.max(Math.abs(coords(p.cell)[0] - coords(ballCell)[0]), Math.abs(coords(p.cell)[1] - coords(ballCell)[1])) })).sort((a, b) => a.id - b.id))
        });
    };
    return Object.freeze({ activeSide: view.side, half: match?.half ?? null, ballKind: ball.kind, ballCell, holder: holder?.id ?? null, holderSide: holder?.side ?? null, scorer: view.scorer, driveClosed: view.closed, turnover: view.turnover, bonus: view.bonus, teams: pair(team(0), team(1)) });
}
