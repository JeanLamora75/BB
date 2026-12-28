import { coords } from '../../index.js';
import { legalPushSquares, planPush } from '../../match/push.js';
export function enumerateCombatPushes(players, attacker, defender, looseBall, carrier, limit = 256, ledger) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid push budget');
    const alternatives = [];
    let checks = 0, truncated = false;
    const a = players.find(p => p.id === attacker), b = players.find(p => p.id === defender);
    if (!a || !b || !a.standing || !b.standing || a.side === b.side)
        return { alternatives, checks, truncated };
    const take = () => { if (checks >= limit || ledger && !ledger.take('checks')) {
        truncated = true;
        return false;
    } checks++; return true; };
    const visit = (from, p, prefix, seen) => {
        if (seen.has(p.id) || p.id === attacker)
            return;
        const nextSeen = new Set([...seen, p.id]);
        const options = legalPushSquares(from, p.cell, players);
        for (let i = 0; i < options.length; i++) {
            if (!take())
                return;
            const dest = options[i].cell, choices = [...prefix, i];
            const next = dest === null ? undefined : players.find(q => q.cell === dest);
            if (next) {
                visit(p.cell, next, choices, nextSeen);
                if (truncated)
                    return;
                continue;
            }
            for (const follow of [false, true]) {
                if (!take())
                    return;
                if (ledger && !ledger.take('candidates')) {
                    truncated = true;
                    return;
                }
                const plan = planPush(players, attacker, defender, choices, follow, looseBall, carrier);
                alternatives.push(Object.freeze({ choices: Object.freeze(choices), follow, plan }));
            }
        }
    };
    visit(a.cell, b, [], new Set());
    return Object.freeze({ alternatives: Object.freeze(alternatives), checks, truncated });
}
export function combatPushAlternatives(view, attacker, defender, limit = 256, ledger) {
    const players = view.players.flatMap(p => p.cell === null ? [] : [{ id: p.id, side: p.side, cell: p.cell, standing: p.status === 'standing' }]);
    const ball = view.ball, carrier = ball.kind === 'held' ? ball.player : null;
    const loose = ball.kind === 'loose' ? ball.cell : null;
    if (ball.kind !== 'held' && ball.kind !== 'loose')
        return { alternatives: [], checks: 0, truncated: false, coverage: 'unresolved-ball' };
    const result = enumerateCombatPushes(players, attacker, defender, loose, carrier, limit, ledger);
    const depth = (at) => Math.abs(view.attackX - coords(at)[0]);
    const alternatives = result.alternatives.map(a => {
        const steps = [...a.plan.steps, ...(a.plan.follow ? [a.plan.follow] : [])];
        const exits = [[], []];
        for (const s of steps)
            if (s.to === null) {
                const p = players.find(p => p.id === s.id);
                exits[p.side].push(p.id);
            }
        const carrierStep = steps.find(s => s.id === carrier);
        const targetStep = steps.find(s => s.id === defender);
        return Object.freeze({ ...a, chainLength: a.plan.steps.length, exits: Object.freeze(exits.map(ids => Object.freeze(ids))), vacatedTarget: !a.follow,
            targetDepthChange: targetStep.to === null ? null : depth(targetStep.from) - depth(targetStep.to),
            carrierDisplacement: carrierStep ?? null, ballResolutionRequired: a.plan.bounce.length > 0 || a.plan.crowdBall.length > 0,
            conditional: true });
    });
    return Object.freeze({ ...result, alternatives: Object.freeze(alternatives), coverage: 'push-geometry-only' });
}
