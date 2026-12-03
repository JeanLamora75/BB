import { neighbors, SKILLS } from '../index.js';
function engaged(a, b) { return a.cell !== null && b.cell !== null && neighbors(a.cell).includes(b.cell); }
export function eligibleAssists(players, actor, target) {
    return players.filter(p => p.id !== actor.id && p.side === actor.side && p.standing && p.tackle && engaged(p, target) && !players.some(q => q.side !== p.side && q.id !== target.id && q.standing && q.tackle && engaged(p, q))).map(p => p.id).sort((a, b) => a - b);
}
export function blockPlan(players, attacker, defender, offensive, defensive) {
    const a = players.find(p => p.id === attacker), b = players.find(p => p.id === defender);
    if (!a || !b || a.side === b.side || !a.standing || !b.standing || !engaged(a, b))
        throw new Error('Blocage illégal');
    const oa = eligibleAssists(players, a, b), da = eligibleAssists(players, b, a);
    const o = offensive ?? oa, d = defensive ?? da;
    if (new Set(o).size !== o.length || new Set(d).size !== d.length || o.some(id => !oa.includes(id)) || d.some(id => !da.includes(id)))
        throw new Error('Soutien illégal');
    const sa = a.strength + o.length, sb = b.strength + d.length;
    const dice = sa === sb ? 1 : Math.max(sa, sb) > 2 * Math.min(sa, sb) ? 3 : 2;
    return { attackerStrength: sa, defenderStrength: sb, dice, chooser: sa >= sb ? a.side : b.side, offensive: [...o], defensive: [...d] };
}
export function rollBlock(plan, rng) { return Array.from({ length: plan.dice }, () => rng.block()); }
export function chooseBlock(plan, faces, side, index) {
    if (side !== plan.chooser || faces.length !== plan.dice || !Number.isInteger(index) || index < 0 || index >= faces.length || faces.some(f => ![0, 1, 2, 3, 4].includes(f)))
        throw new Error('Choix de dé illégal');
    return faces[index];
}
export function blockOutcome(face, aSkills, bSkills, use = {}) {
    const aBlock = aSkills.includes(SKILLS.Block) && use.attackerBlock !== false;
    const bBlock = bSkills.includes(SKILLS.Block) && use.defenderBlock !== false;
    const dodge = bSkills.includes(SKILLS.Dodge) && use.defenderDodge !== false;
    let push = false, attackerDown = false, defenderDown = false;
    switch (face) {
        case 0:
            attackerDown = true;
            break;
        case 1:
            attackerDown = !aBlock;
            defenderDown = !bBlock;
            break;
        case 2:
            push = true;
            break;
        case 3:
            push = true;
            defenderDown = !dodge;
            break;
        case 4:
            push = true;
            defenderDown = true;
            break;
        default: throw new Error('Face invalide');
    }
    return { push, attackerDown, defenderDown, turnover: attackerDown };
}
