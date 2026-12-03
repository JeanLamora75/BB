import { individualStats } from './individual.js';
const add = (r, k) => { r[k] = (r[k] ?? 0) + 1; };
const side = (v) => v === 0 || v === 1 ? v : null;
const nonnegative = (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const sum = (ps, key) => ps.reduce((a, p) => a + p[key], 0);
const nullableSum = (ps, key) => ps.some(p => p[key] === null) ? null : ps.reduce((a, p) => a + (p[key] ?? 0), 0);
export function teamStats(events, teams, officialScore) {
    const individual = individualStats(events, teams);
    const owner = new Map(individual.players.map(p => [p.id, p.side]));
    const actor = (id) => typeof id === 'number' ? owner.get(id) ?? null : null;
    const rows = [0, 1].map(s => {
        const ps = individual.players.filter(p => p.side === s);
        const byAction = {};
        for (const p of ps)
            for (const [k, n] of Object.entries(p.byAction))
                byAction[k] = (byAction[k] ?? 0) + n;
        return { side: s, teamId: teams[s].id, score: 0, result: null, automaticPoints: 0,
            touchdowns: sum(ps, 'touchdowns'), actions: sum(ps, 'actions'), byAction,
            pickups: sum(ps, 'pickups'), catches: sum(ps, 'catches'), handoffs: 0,
            passesAttempted: sum(ps, 'passesAttempted'), accurateThrows: sum(ps, 'accurateThrows'),
            completedPasses: nullableSum(ps, 'completedPasses'), interceptions: nullableSum(ps, 'interceptions'),
            casualtiesCredited: nullableSum(ps, 'casualtiesCredited'), eventStarPlayerPoints: nullableSum(ps, 'eventStarPlayerPoints'),
            blocks: sum(ps, 'blocks'), fouls: sum(ps, 'fouls'), knockdownsSuffered: sum(ps, 'knockdownsSuffered'),
            teamRerolls: sum(ps, 'teamRerolls'), skillRerolls: sum(ps, 'skillRerolls'), unattributedTeamRerolls: 0,
            turnovers: 0, turnoverSignals: 0, turnoversByCause: {}, bonusTurnovers: 0,
            koSuffered: 0, injuriesSuffered: 0, stunsSuffered: 0, ejections: 0, koRecoveries: 0,
            possessionTurnStarts: null, ballRecoveriesAndCatches: sum(ps, 'pickups') + sum(ps, 'catches') };
    });
    const unassigned = {};
    const dice = { d6: Array(6).fill(0), d8: Array(8).fill(0), d3: Array(3).fill(0), block: Array(5).fill(0), otherUniform: 0 };
    const die = (hist, v, base = 1) => { if (typeof v === 'number' && Number.isInteger(v) && v >= base && v < base + hist.length)
        hist[v - base] = hist[v - base] + 1;
    else
        add(unassigned, 'die-invalid'); };
    const pair = (d) => { die(dice.d6, d.die1); die(dice.d6, d.die2); };
    let active = null, bonus = false, seen = false;
    let possessionCoverage = true;
    const possession = [0, 0];
    for (const e of events) {
        const d = e.data, p = actor(d.player);
        switch (e.type) {
            case 'stat-contract':
                active = null;
                bonus = false;
                seen = false;
                break;
            case 'ball-loose':
            case 'ball-airborne':
                active = null;
                seen = false;
                break;
            case 'turn-start':
                active = side(d.side);
                bonus = false;
                seen = false;
                if (active === null)
                    add(unassigned, 'turn-start');
                if (d.possessionObserved !== true)
                    possessionCoverage = false;
                else if (d.possessionSide === 0 || d.possessionSide === 1)
                    possession[d.possessionSide] = possession[d.possessionSide] + 1;
                else if (d.possessionSide !== null)
                    possessionCoverage = false;
                break;
            case 'bonus-start':
                active = side(d.side);
                bonus = true;
                seen = false;
                break;
            case 'turn-end':
            case 'bonus-end':
                active = null;
                seen = false;
                bonus = false;
                break;
            case 'turnover': {
                const s = side(d.side);
                if (s === null) {
                    add(unassigned, 'turnover');
                    break;
                }
                const t = rows[s];
                t.turnoverSignals++;
                if (active !== s) {
                    add(unassigned, 'turnover-without-active-turn');
                    break;
                }
                if (!seen) {
                    seen = true;
                    t.turnovers++;
                    if (bonus)
                        t.bonusTurnovers++;
                    add(t.turnoversByCause, typeof d.cause === 'string' ? d.cause : 'unknown');
                }
                break;
            }
            case 'empty-setup':
                if (nonnegative(d.available0) && nonnegative(d.available1)) {
                    if (d.available0 > 0 && d.available1 === 0)
                        rows[0].automaticPoints++;
                    else if (d.available1 > 0 && d.available0 === 0)
                        rows[1].automaticPoints++;
                    else if (d.available0 > 0 && d.available1 > 0)
                        add(unassigned, 'empty-setup');
                }
                else
                    add(unassigned, 'empty-setup');
                break;
            case 'handoff':
                if (p !== null)
                    rows[p].handoffs++;
                else
                    add(unassigned, 'handoff');
                break;
            case 'dice-roll':
            case 'dice-reroll':
                die(dice.d6, d.roll);
                break;
            case 'block-roll':
            case 'block-reroll':
                if (typeof d.dice === 'string' && d.dice.length)
                    for (const n of d.dice.split(','))
                        die(dice.block, Number(n), 0);
                else
                    add(unassigned, 'block-dice');
                if (e.type === 'block-reroll' && p === null) {
                    if (active !== null) {
                        rows[active].teamRerolls++;
                        rows[active].unattributedTeamRerolls++;
                    }
                    else
                        add(unassigned, 'block-reroll');
                }
                break;
            case 'crowd-roll':
            case 'weather-roll':
            case 'armor':
            case 'foul-armor':
                pair(d);
                break;
            case 'injury':
            case 'foul-injury':
            case 'crowd-injury':
            case 'kickoff-injury':
                if (e.type !== 'kickoff-injury')
                    pair(d);
                if (p === null)
                    add(unassigned, e.type);
                else if (d.status === 'ko')
                    rows[p].koSuffered++;
                else if (d.status === 'injured')
                    rows[p].injuriesSuffered++;
                else if (d.status === 'stunned')
                    rows[p].stunsSuffered++;
                break;
            case 'kickoff-stun':
                if (p !== null)
                    rows[p].stunsSuffered++;
                else
                    add(unassigned, e.type);
                break;
            case 'ejection':
                if (p !== null)
                    rows[p].ejections++;
                else
                    add(unassigned, e.type);
                break;
            case 'ko-roll':
                die(dice.d6, d.roll);
                if (p !== null && typeof d.roll === 'number' && d.roll >= 4)
                    rows[p].koRecoveries++;
                break;
            case 'heat-roll':
            case 'bribe-roll':
                die(dice.d6, d.roll);
                break;
            case 'kickoff-draw':
                pair(d);
                die(dice.d6, d.distance);
                die(dice.d8, d.direction, 0);
                break;
            case 'kickoff-random':
                if (d.kind === 'die' && d.bound === 6)
                    die(dice.d6, d.value);
                else if (d.kind === 'die' && d.bound === 3)
                    die(dice.d3, d.value);
                else if (d.kind === 'uniform' && d.bound === 8)
                    die(dice.d8, d.value, 0);
                else if (d.kind === 'uniform')
                    dice.otherUniform++;
                else
                    add(unassigned, 'kickoff-random');
                break;
            case 'bounce-roll':
            case 'kickoff-bounce':
            case 'pass-scatter':
                die(dice.d8, d.direction, 0);
                break;
            case 'throw-in':
                die(dice.d6, d.direction);
                die(dice.d6, d.d1);
                die(dice.d6, d.d2);
                break;
        }
    }
    // Historical journals without explicit turn samples cannot establish possession.
    const hasSamples = events.some(e => e.type === 'turn-start');
    for (const t of rows) {
        t.score = t.touchdowns + t.automaticPoints;
        if (possessionCoverage && hasSamples)
            t.possessionTurnStarts = possession[t.side];
    }
    if (officialScore !== undefined) {
        if (officialScore.length !== 2 || officialScore.some((n, i) => !nonnegative(n) || n !== rows[i].score))
            throw new Error('Score TurnClock incohérent avec le journal');
        for (const t of rows)
            t.result = t.score === rows[1 - t.side].score ? 'draw' : t.score > rows[1 - t.side].score ? 'win' : 'loss';
    }
    return { schema: 'bb-team-stats-v1', teams: rows, dice, unassigned, individualCoverage: individual.coverage, individualUnassigned: individual.unassigned,
        scoreVerified: officialScore !== undefined, limitations: ['Possession : échantillons au début des tours ordinaires, pas une durée ni un pourcentage temporel.', 'Turnovers : premier signal par tour actif, hors touchdown, bonus ventilés ; journal historique sans contexte signalé.', 'Dés : distributions globales observées, sans attribution arbitraire aux équipes.', 'KO et blessures : événements subis, pas joueurs uniques ni attribution de responsabilité.', 'Résultat final uniquement avec score TurnClock fourni.'] };
}
