import { blockOutcome, blockPlan } from '../../match/block.js';
import { blockPlayers } from '../block-evaluation.js';
import { validMacroPath, macroContext } from './macro-actions.js';
import { terminalValid } from './macro-executor.js';
const faces = [0, 1, 2, 2, 3, 4];
export function blockDistribution(plan, aSkills, bSkills, attackerSide) {
    if (![1, 2, 3].includes(plan.dice))
        throw new RangeError('Invalid block dice');
    const outcomes = Object.freeze([0, 1, 2, 3, 4].map(f => Object.freeze(blockOutcome(f, aSkills, bSkills))));
    const rolls = [];
    const visit = (prefix) => {
        if (prefix.length === plan.dice) {
            rolls.push(Object.freeze({ faces: Object.freeze(prefix), probability: 1 / 6 ** plan.dice }));
            return;
        }
        for (const f of faces)
            visit([...prefix, f]);
    };
    visit([]);
    const bounds = (predicate) => {
        let possible = 0, forced = 0;
        for (const r of rolls) {
            const flags = r.faces.map(f => predicate(outcomes[f]));
            if (flags.some(Boolean))
                possible += r.probability;
            if (flags.every(Boolean))
                forced += r.probability;
        }
        return Object.freeze({ minimum: Math.min(1, forced), maximum: Math.min(1, possible), ifChooserFavors: Math.min(1, possible), ifChooserOpposes: Math.min(1, forced) });
    };
    return Object.freeze({ chooser: plan.chooser, attackerChooses: plan.chooser === attackerSide, rolls: Object.freeze(rolls), outcomes,
        safeKnockdown: bounds(o => o.defenderDown && !o.attackerDown), turnover: bounds(o => o.turnover), push: bounds(o => o.push), defenderDown: bounds(o => o.defenderDown) });
}
export function combatSupportAlternatives(view, actions, combat, limit = 256) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid combat budget');
    const entries = [];
    let checks = 0, truncated = false;
    const finish = () => Object.freeze({ entries: Object.freeze(entries), diagnostics: Object.freeze({ checks, truncated, coverage: 'supplied-actions-only' }) });
    if (macroContext(view) !== 'normal')
        return finish();
    const moves = actions.filter((a) => a.kind === 'move' && a.player === a.path.player && !a.path.hasBall && validMacroPath(view, a.path));
    const attacks = combat.filter(a => a.player === a.path.player && validMacroPath(view, a.path, true) && terminalValid(view, a, true) && (a.kind !== 'blitz' || !view.used.includes('blitz')));
    const take = () => { if (checks >= limit) {
        truncated = true;
        return false;
    } checks++; return true; };
    const assess = (v, a, s) => {
        const board = blockPlayers(v).map(p => p.id === a.player ? { ...p, cell: a.path.destination, standing: true, tackle: true } : p);
        const plan = blockPlan(board, a.player, a.target);
        const actor = board.find(p => p.id === a.player), target = board.find(p => p.id === a.target);
        return Object.freeze({ attack: a, support: s, plan: Object.freeze({ ...plan, offensive: Object.freeze([...plan.offensive]), defensive: Object.freeze([...plan.defensive]) }), distribution: blockDistribution(plan, actor.skills, target.skills, actor.side), supportSuccess: s?.path.success ?? null, pathProbabilityRecomputed: false });
    };
    const base = new Map();
    for (const a of attacks) {
        if (!take())
            return finish();
        const e = assess(view, a, null);
        base.set(a, e);
        entries.push(e);
    }
    for (const s of moves)
        for (const a of attacks) {
            if (!take())
                return finish();
            if (s.player === a.player)
                continue;
            const projected = { ...view, players: view.players.map(p => p.id === s.player ? { ...p, cell: s.path.destination, status: 'standing', activated: true } : p) };
            if (!validMacroPath(projected, a.path, true) || !terminalValid(projected, a, true))
                continue;
            const e = assess(projected, a, s), b = base.get(a);
            if (e.plan.attackerStrength - e.plan.defenderStrength > b.plan.attackerStrength - b.plan.defenderStrength || e.plan.dice !== b.plan.dice || e.plan.chooser !== b.plan.chooser)
                entries.push(e);
        }
    return finish();
}
