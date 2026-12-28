import { blockPlan } from '../../match/block.js';
import { blockPlayers } from '../block-evaluation.js';
import { blockDistribution } from './combat-odds.js';
import { coords, neighbors } from '../../index.js';
import { eligible, findPaths, SearchBudget, zones } from '../paths.js';
import { settleMovement, validStep, resolveCarrierBlock } from './executor.js';
const distance = (a, b) => Math.max(Math.abs(coords(a)[0] - coords(b)[0]), Math.abs(coords(a)[1] - coords(b)[1]));
export function playExperimentalBonus(d, budget) {
    const side = d.side;
    let actions = 0, blitzes = 0, combatChecks = 0;
    let reason = 'transition';
    while (d.bonusActive && d.side === side && !d.closed && d.scorer === null) {
        const v = d.tacticalView();
        if (v.blocked || v.activation)
            throw new Error('V2X bonus: unresolved phase');
        if (v.turnover || actions >= 11 || !budget.remaining) {
            reason = v.turnover ? 'turnover' : actions >= 11 ? 'limit' : 'budget';
            d.endTurn();
            break;
        }
        const ball = v.ball;
        const target = ball.kind === 'loose' || ball.kind === 'airborne' ? ball.cell : null;
        if (target === null) {
            reason = 'no-target';
            d.endTurn();
            break;
        }
        const enemy = side === 0 ? 1 : 0;
        const actors = v.players.filter(p => eligible(v, p) && p.status === 'standing').sort((a, b) => distance(a.cell, target) - distance(b.cell, target) || a.id - b.id);
        let best = null, value = 0, attack = null;
        let checks = 128;
        for (let i = 0; i < actors.length && budget.remaining; i++) {
            const p = actors[i];
            const local = new SearchBudget(Math.ceil(budget.remaining / (actors.length - i)));
            const result = findPaths(v, p.id, local, true, 'local');
            for (let j = 0; j < local.used; j++)
                budget.take();
            for (const path of result.paths) {
                if (path.success !== 1 || !path.steps.length || path.steps.some(s => s.kind !== 'step'))
                    continue;
                if (!v.used.includes('blitz') && path.spent < p.player.profile.ma) {
                    for (const q of v.players) {
                        if (q.side !== enemy || q.status !== 'standing' || q.cell === null || distance(q.cell, target) > 2 || !neighbors(path.destination).includes(q.cell) || checks <= 0)
                            continue;
                        checks--;
                        combatChecks++;
                        const board = blockPlayers(v).map(b => b.id === p.id ? { ...b, cell: path.destination } : b);
                        const plan = blockPlan(board, p.id, q.id);
                        const odds = blockDistribution(plan, p.player.profile.skills, q.player.profile.skills, side);
                        if (!odds.attackerChooses || odds.turnover.minimum > 0.1)
                            continue;
                        const score = 24 * odds.safeKnockdown.maximum + 8 * odds.push.maximum - 20 * odds.turnover.minimum - path.steps.length;
                        if (score > value) {
                            best = path;
                            value = score;
                            attack = q.id;
                        }
                    }
                }
                if (zones(v, enemy, path.destination) > 0)
                    continue;
                const gain = distance(p.cell, target) - distance(path.destination, target);
                if (gain <= 0 || distance(path.destination, target) > 2)
                    continue;
                const score = 10 * gain + Number(path.destination === target) * 20 - path.steps.length;
                if (score > value) {
                    best = path;
                    value = score;
                    attack = null;
                }
            }
        }
        if (!best) {
            reason = 'no-action';
            d.endTurn();
            break;
        }
        if (!validStep(d, best, best.steps[0]))
            throw new Error('V2X bonus: invalid first step');
        d.begin(best.player, attack === null ? 'move' : 'blitz');
        for (const step of best.steps) {
            if (!d.bonusActive || d.turnover || d.closed || d.scorer !== null)
                break;
            if (step.kind !== 'step' || !validStep(d, best, step))
                break;
            d.step(step.to);
            settleMovement(d, 'BONUS_COVERAGE');
        }
        if (attack !== null && d.bonusActive && !d.turnover && !d.closed && d.scorer === null && d.activation) {
            const current = d.tacticalView();
            const a = current.players.find(p => p.id === best.player), b = current.players.find(p => p.id === attack);
            if (a?.cell === best.destination && b?.cell != null && b.status === 'standing' && neighbors(a.cell).includes(b.cell)) {
                blitzes++;
                d.startBlock(b.id);
                settleMovement(d, 'BONUS_COVERAGE');
                if (d.blockPending)
                    resolveCarrierBlock(d, d.tacticalView(), a, b, undefined, 'BONUS_COVERAGE');
            }
        }
        if (d.bonusActive && d.side === side && d.activation && !d.tacticalView().blocked && !d.turnover)
            d.finishAction();
        actions++;
        d.assertConsistent();
    }
    return { actions, blitzes, combatChecks, used: budget.used, reason, bonusEnded: !d.bonusActive, landingActive: d.landingActive };
}
