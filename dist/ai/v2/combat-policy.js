import { coords } from '../../index.js';
import { SearchBudget } from '../paths.js';
import { combatObjectives } from './combat-context.js';
import { retryContext } from './combat-retry.js';
import { bribeContext } from './combat-attrition.js';
import { combatPushAlternatives } from './combat-push.js';
import { blitzContinuation } from './blitz-continuation.js';
import { blockOutcome } from '../../match/block.js';
export function policyRetry(d, m, match, policy) {
    if (d.pending && d.pending.roll >= d.pending.required)
        return 'decline';
    const c = retryContext(d, match, combatObjectives(d.tacticalView(), m)), choice = policy.retry?.(c) ?? null;
    if (choice !== null && !c.options.includes(choice))
        throw new Error('Illegal policy retry');
    return choice;
}
export function policyBlock(d, m, match, policy) {
    if (!policy.block)
        return false;
    for (let attempt = 0; attempt < 2; attempt++) {
        const b = d.blockPending, v = d.tacticalView();
        if (!b || !v.activation)
            throw new Error('Missing policy block');
        const a = v.players.find(p => p.id === v.activation.id), target = v.players.find(p => p.id === b.target);
        const pushes = combatPushAlternatives(v, a.id, target.id, policy.pushBudget ?? 256, policy.pushLedger);
        const choices = b.faces.flatMap((f, index) => blockOutcome(f, a.player.profile.skills, target.player.profile.skills).push ? pushes.alternatives.map(p => ({ index, choices: p.choices, follow: p.follow, geometryValue: (() => {
                const depth = (cell) => Math.abs(v.attackX - coords(cell)[0]);
                const exits = 3 * (p.exits[1 - v.side].length - p.exits[v.side].length);
                const carrier = p.carrierDisplacement;
                const ball = v.ball;
                const holder = ball.kind === 'held' ? v.players.find(q => q.id === ball.player) : undefined;
                const displacement = carrier && carrier.to !== null && holder ? (depth(carrier.from) - depth(carrier.to)) * 0.5 : 0;
                const lane = p.vacatedTarget && depth(target.cell) < depth(a.cell) ? 0.5 : 0;
                const followCell = p.plan.follow?.to;
                const support = holder?.side === v.side && holder.id !== a.id && holder.cell !== null && followCell != null && Math.max(Math.abs(coords(followCell)[0] - coords(holder.cell)[0]), Math.abs(coords(followCell)[1] - coords(holder.cell)[1])) <= 1 ? 0.75 : 0;
                return exits + displacement + lane + support - (p.ballResolutionRequired ? 0.5 : 0);
            })() })) : [{ index, choices: [], follow: false }]);
        const retry = retryContext(d, match, combatObjectives(v, m));
        const selected = policy.block({ retry, faces: [...b.faces], chooser: b.plan.chooser, choices, truncated: pushes.truncated });
        if (pushes.truncated)
            policy.observe?.('block-truncated');
        if (selected === null) {
            policy.observe?.('block-fallback');
            return false;
        }
        if (selected === 'reroll') {
            if (!retry.options.includes('team'))
                throw new Error('Illegal block reroll');
            policy.observe?.('block-reroll');
            d.rerollBlock();
            continue;
        }
        const legal = choices.find(c => c.index === selected.index && c.follow === selected.follow && JSON.stringify(c.choices) === JSON.stringify(selected.choices));
        if (!legal)
            throw new Error('Illegal policy block choice');
        policy.observe?.('block-selected');
        d.resolveBlock(b.plan.chooser, legal.index, legal.choices, legal.follow);
        return true;
    }
    throw new Error('Unresolved policy block');
}
export function policyContinuation(d, policy) {
    if (!policy.continuation)
        return null;
    const ledger = policy.continuationLedger;
    const budget = new SearchBudget(Math.min(policy.pathBudget ?? 256, ledger?.remaining('paths') ?? Number.MAX_SAFE_INTEGER));
    if (budget.remaining === 0) {
        policy.observe?.('continuation-budget');
        return null;
    }
    const c = (() => { try {
        return blitzContinuation(d.tacticalView(), budget);
    }
    finally {
        if (ledger && !ledger.take('paths', budget.used))
            throw new Error('Continuation exceeded allowance');
    } })();
    if (!c.available) {
        policy.observe?.('continuation-unavailable');
        return null;
    }
    const selected = policy.continuation(c);
    if (selected === null) {
        policy.observe?.('continuation-declined');
        return null;
    }
    const legal = c.paths.find(p => JSON.stringify(p.path) === JSON.stringify(selected));
    if (!legal)
        throw new Error('Illegal blitz continuation');
    policy.observe?.('continuation-selected');
    return legal.path;
}
export function policyBribe(d, match, policy) {
    const c = bribeContext(d, match), choice = policy.bribe?.(c) ?? false;
    if (choice && !c.available)
        throw new Error('Illegal policy bribe');
    return choice;
}
