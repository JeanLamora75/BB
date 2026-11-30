const LIMITATIONS = Object.freeze([
    'Sans contrat causal sur chaque drive, complétions/interceptions/sorties et XP restent inconnus (null).',
    'Les blessures subies ne prouvent pas une blessure infligée ; seules les sorties causées par blocage comptent dans XP événementiels.',
    'Les points XP événementiels excluent le MVP et toute progression persistante.',
    'Les relances de blocage des anciens journaux sans auteur restent non attribuées.'
]);
function idOf(v) { return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 32 ? v : null; }
export function individualStats(events, teams) {
    const out = new Map();
    for (const side of [0, 1])
        teams[side].players.forEach((p, i) => {
            if (i >= 16)
                throw new Error('Effectif incompatible avec identifiants numériques');
            const id = side * 16 + i;
            out.set(id, { id, side, rosterId: `${side}:${p.id}`, actions: 0, byAction: {},
                touchdowns: 0, pickups: 0, catches: 0, passesAttempted: 0, accurateThrows: 0,
                completedPasses: 0, interceptions: 0, casualtiesCredited: 0, blocks: 0, fouls: 0, knockdownsSuffered: 0, teamRerolls: 0, skillRerolls: 0 });
        });
    const contracts = events.filter(e => e.type === 'stat-contract' && e.data.individual === 1).length;
    const drives = events.filter(e => e.type === 'ball-loose' || e.type === 'ball-airborne').length;
    const causal = contracts > 0 && contracts === drives;
    const unassigned = {};
    const note = (kind) => { unassigned[kind] = (unassigned[kind] ?? 0) + 1; };
    let previous = -1;
    for (const e of events) {
        if (e.version !== 1 || e.seq !== previous + 1)
            throw new Error('Journal v1 non contigu');
        previous = e.seq;
        const d = e.data;
        const key = e.type === 'block-roll' ? 'attacker' : e.type === 'foul-armor' ? 'attacker' : 'player';
        const id = idOf(d[key]);
        const p = id === null ? undefined : out.get(id);
        switch (e.type) {
            case 'action-start':
                if (!p) {
                    note('action-start');
                    break;
                }
                if (typeof d.action !== 'string') {
                    note('action-invalid');
                    break;
                }
                p.actions++;
                p.byAction[d.action] = (p.byAction[d.action] ?? 0) + 1;
                break;
            case 'touchdown':
                if (p)
                    p.touchdowns++;
                else
                    note('touchdown');
                break;
            case 'pickup':
                if (p)
                    p.pickups++;
                else
                    note('pickup');
                break;
            case 'catch':
                if (p)
                    p.catches++;
                else
                    note('catch');
                break;
            case 'pass-roll':
                if (p) {
                    p.passesAttempted++;
                    if (d.result === 'accurate')
                        p.accurateThrows++;
                }
                else
                    note('pass-roll');
                break;
            case 'pass-completed':
                if (p)
                    p.completedPasses++;
                else
                    note('pass-completed');
                break;
            case 'interception-success':
                if (p)
                    p.interceptions++;
                else
                    note('interception-success');
                break;
            case 'casualty-awarded':
                if (p)
                    p.casualtiesCredited++;
                else
                    note('casualty-awarded');
                break;
            case 'block-roll':
                if (p)
                    p.blocks++;
                else
                    note('block-roll');
                break;
            case 'foul-armor':
                if (p)
                    p.fouls++;
                else
                    note('foul-armor');
                break;
            case 'knockdown':
                if (p)
                    p.knockdownsSuffered++;
                else
                    note('knockdown');
                break;
            case 'dice-reroll':
                if (p && d.source === 'team')
                    p.teamRerolls++;
                else if (p && d.source === 'skill')
                    p.skillRerolls++;
                else
                    note('dice-reroll');
                break;
            case 'block-reroll':
                if (p)
                    p.teamRerolls++;
                else
                    note('block-reroll');
                break;
            case 'injury':
            case 'foul-injury':
            case 'crowd-injury':
            case 'kickoff-injury':
                note('injury-cause-unavailable');
                break;
        }
    }
    return Object.freeze({ schema: 'bb-individual-stats-v1',
        players: Object.freeze([...out.values()].map(p => Object.freeze({ ...p, byAction: Object.freeze({ ...p.byAction }),
            completedPasses: causal ? p.completedPasses : null, interceptions: causal ? p.interceptions : null,
            casualtiesCredited: causal ? p.casualtiesCredited : null,
            eventStarPlayerPoints: causal ? 3 * p.touchdowns + p.completedPasses + 2 * p.interceptions + 2 * p.casualtiesCredited : null,
            injuriesCaused: null, starPlayerPoints: null }))),
        coverage: causal ? 'causal-v1' : 'legacy-incomplete',
        limitations: LIMITATIONS, unassigned: Object.freeze({ ...unassigned }) });
}
