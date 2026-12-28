import { blockPlan, blockOutcome } from '../../match/block.js';
import { blockPlayers } from '../block-evaluation.js';
import { coords, neighbors, SKILLS } from '../../index.js';
import { zones, eligible, findPaths, SearchBudget } from '../paths.js';
import { historicalPassRange, interceptionCandidates, HISTORICAL_PASS_CHART } from '../../match/pass.js';
import { strategicPolicy } from './strategy.js';
import { analyzeContext, scoringHorizon } from './context.js';
// Geometry only: no claim that an opponent can execute the optimistic route.
export function analyzeThreat(view) {
    const context = analyzeContext(view);
    if (context.possession !== 'enemy')
        return null;
    const carrier = view.players.find(p => p.id === context.carrierId);
    if (!carrier || carrier.cell === null)
        return null;
    const at = carrier.cell, goalX = view.attackX === 25 ? 0 : 25;
    const x = coords(at)[0], distance = Math.abs(x - goalX);
    const profile = carrier.player.profile;
    const movement = profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
    const optimisticHorizon = scoringHorizon(distance, movement, movement);
    const match = view.match;
    const opponentTurnsRemaining = match && !view.bonus
        ? Math.max(0, (match.turnsPerHalf ?? 8) - match.turns[carrier.side]) : null;
    const urgency = opponentTurnsRemaining === 0 ? 'beyond-horizon'
        : optimisticHorizon === null ? 'unknown'
            : optimisticHorizon <= 1 ? 'immediate'
                : opponentTurnsRemaining === null ? 'unknown'
                    : optimisticHorizon <= opponentTurnsRemaining ? 'within-half' : 'beyond-horizon';
    const adjacentDefenders = view.players.filter(p => p.side === view.side && p.status === 'standing' && p.cell !== null && neighbors(at).includes(p.cell)).map(p => p.id).sort((a, b) => a - b);
    const forwardCells = neighbors(at).filter(c => Math.abs(coords(c)[0] - goalX) < distance).sort((a, b) => a - b);
    const uncoveredForwardCells = forwardCells.filter(c => zones(view, view.side, c) === 0 && !view.players.some(p => p.cell === c));
    return { carrierId: carrier.id, carrierCell: at, goalX, distance, opponentTurnsRemaining, optimisticHorizon, urgency, adjacentDefenders, forwardCells, uncoveredForwardCells };
}
// Independent geometric map. No opponent action or successful pass is assumed.
export function analyzeGlobalThreat(view) {
    const threat = analyzeThreat(view);
    if (!threat)
        return null;
    const carrier = view.players.find(p => p.id === threat.carrierId);
    const distance = (at) => Math.abs(coords(at)[0] - threat.goalX);
    const reach = (p) => p.player.profile.ma + (p.player.profile.skills.includes(SKILLS.Sprint) ? 3 : 2);
    const receivers = view.players.filter(p => p.side !== view.side && p.id !== carrier.id && p.cell !== null && p.status === 'standing').map(p => ({
        player: p.id, cell: p.cell, distance: distance(p.cell), reach: reach(p),
        advanced: distance(p.cell) < threat.distance,
        scoringReach: distance(p.cell) <= reach(p),
        marked: zones(view, view.side, p.cell) > 0
    })).sort((a, b) => Number(b.scoringReach) - Number(a.scoringReach) || a.distance - b.distance || a.player - b.player);
    // Forward geometric envelope, expanded by ordinary neighboring squares.
    // Includes occupied cells, which are reported separately from tackle zones.
    const seen = new Set([threat.carrierCell]);
    let frontier = [threat.carrierCell];
    for (let i = 0; i < reach(carrier) && frontier.length; i++) {
        const next = [];
        for (const at of frontier)
            for (const to of neighbors(at)) {
                if (seen.has(to) || distance(to) > threat.distance)
                    continue;
                seen.add(to);
                next.push(to);
            }
        frontier = next;
    }
    const lanes = [...seen].filter(at => distance(at) < threat.distance).sort((a, b) => a - b).map(at => ({
        cell: at, distance: distance(at), coverage: zones(view, view.side, at),
        occupiedByDefender: view.players.some(p => p.side === view.side && p.cell === at),
        occupiedByOpponent: view.players.some(p => p.side !== view.side && p.cell === at)
    }));
    return { carrier: threat, receivers, lanes };
}
export function carrierBlockOdds(view, p, carrier) {
    const plan = blockPlan(blockPlayers(view), p.id, carrier.id);
    const faces = [0, 1, 2, 2, 3, 4].map(f => blockOutcome(f, p.player.profile.skills, carrier.player.profile.skills));
    const own = plan.chooser === view.side;
    const knock = faces.filter(f => f.defenderDown && !f.attackerDown).length / 6;
    const safe = faces.filter(f => !f.attackerDown).length / 6;
    const success = own ? 1 - (1 - knock) ** plan.dice : knock ** plan.dice;
    const turnover = own ? (1 - safe) ** plan.dice : 1 - safe ** plan.dice;
    return { success, turnover };
}
// Optimistic geometric bound: even a leap cannot cross more than two
// squares per movement point. Ignore obstacles and standing cost here.
export function canAffectLocalDefense(p, relevant) {
    if (p.cell === null)
        return false;
    const [x, y] = coords(p.cell);
    const reach = 2 * p.player.profile.ma;
    for (const at of relevant) {
        const [tx, ty] = coords(at);
        if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= reach)
            return true;
    }
    return false;
}
// Prefer certain positional preparation before a risky attack when protecting
// a lead, unless the carrier can score immediately. Replan after activation.
export function prioritizeDefense(urgent, protectLead, attack, local, receiver, screen, support) {
    const safeLocal = local?.path.success === 1 ? local : undefined;
    if (urgent)
        return attack ?? safeLocal ?? receiver ?? screen ?? support ?? local;
    if (protectLead) {
        if (attack && attack.turnover === 0)
            return attack;
        return receiver ?? screen ?? safeLocal ?? attack ?? support ?? local;
    }
    return attack ?? support ?? safeLocal ?? receiver ?? screen ?? local;
}
// Catalogue preferences are ordinal, not dice modifiers.
export function defensivePreferences(view) {
    const t = view.v2Tactic;
    return t?.strategyId.startsWith('def_') ? t : null;
}
export function defensiveLaneWeight(view, at, distance, carrierDistance) {
    const t = defensivePreferences(view);
    const base = distance <= carrierDistance / 2 ? 2 : 1;
    if (!t)
        return base;
    const lateral = Math.abs(coords(at)[1] - 7) / 7;
    return base * (1 + (t.parameters.width - 50) / 100 * (2 * lateral - 1)) *
        (1 + t.parameters.depth / 100 * (1 - distance / Math.max(1, carrierDistance)));
}
export function tacticalDefenseOrder(view) {
    const t = defensivePreferences(view);
    if (!t)
        return null;
    if (t.strategyId === 'def_wall' || t.strategyId === 'def_chevron' || t.strategyId === 'def_deep')
        return 'screen';
    if (t.strategyId === 'def_anchor')
        return 'receiver';
    return 'pressure';
}
// Independent ranking; block rules and player conversion are shared mechanics.
export function chooseDefense(view, budget, allowSupport = true) {
    if (view.blocked || view.turnover)
        return { kind: 'end', reason: 'blocked' };
    const threat = analyzeThreat(view);
    if (!threat || view.activation || view.bonus)
        return { kind: 'end', reason: 'unsupported-context' };
    if (!budget.remaining)
        return { kind: 'end', reason: 'budget-exhausted' };
    const context = analyzeContext(view);
    const strategy = strategicPolicy(context);
    const urgent = threat.urgency === 'immediate';
    const protectLead = (context.scoreMargin ?? 0) > 0 && context.turnsRemaining !== null && context.turnsRemaining <= 2;
    const tactic = defensivePreferences(view);
    const order = tacticalDefenseOrder(view);
    const positional = !urgent && (order === 'screen' || order === 'receiver');
    const maximumTurnover = urgent ? 1 / 3 : tactic ? strategy.turnoverMaximum * Math.min(1, 0.75 + tactic.parameters.risk / 100) : strategy.turnoverMaximum;
    const carrier = view.players.find(p => p.id === threat.carrierId);
    const units = view.players.filter(p => eligible(view, p)).sort((a, b) => a.id - b.id);
    const preferSafe = (protectLead || positional) && !urgent;
    const betterAttack = (a, b) => {
        if (preferSafe && (a.turnover === 0) !== (b.turnover === 0))
            return a.turnover === 0;
        return a.success > b.success || a.success === b.success && a.turnover < b.turnover;
    };
    let bestBlock;
    let truncated = false;
    for (const p of units) {
        if (p.status !== 'standing' || carrier.status !== 'standing' || !neighbors(p.cell).includes(threat.carrierCell))
            continue;
        if (!budget.take()) {
            truncated = true;
            break;
        }
        const { success, turnover } = carrierBlockOdds(view, p, carrier);
        if (success < strategy.attackMinimum || turnover > maximumTurnover + 1e-9)
            continue;
        if (!bestBlock || betterAttack({ success, turnover }, bestBlock))
            bestBlock = { kind: 'block', intention: 'ATTACK_CARRIER', player: p.id, target: carrier.id, success, turnover };
    }
    if (bestBlock && (!protectLead && !positional || urgent || bestBlock.turnover === 0))
        return bestBlock;
    const targets = threat.forwardCells.filter(c => !view.players.some(p => p.cell === c));
    const coverage = (v) => targets.filter(c => zones(v, v.side, c) > 0 || v.players.some(p => p.side === v.side && p.cell === c)).length;
    const base = coverage(view), adjacent = threat.adjacentDefenders.length;
    const attackers = units.filter(p => p.status === 'standing' && neighbors(p.cell).includes(threat.carrierCell));
    const baselineOdds = new Map();
    // Charge a bounded map evaluation and retain local policy if no quota remains.
    const map = budget.remaining >= 8 && budget.take() ? analyzeGlobalThreat(view) : null;
    const lanes = map?.lanes.filter(l => !l.occupiedByOpponent) ?? [];
    const covered = (v, at) => zones(v, v.side, at) > 0 || v.players.some(p => p.side === v.side && p.cell === at);
    const screenGain = (projected) => {
        let gain = 0;
        for (const l of lanes) {
            const before = l.coverage > 0 || l.occupiedByDefender;
            const after = covered(projected, l.cell);
            // Weight squares nearer the defended end zone, without fixed formation.
            if (before && !after && l.distance <= threat.distance / 2)
                return -Infinity;
            gain += (Number(after) - Number(before)) * (urgent ? (l.distance <= threat.distance / 2 ? 2 : 1) : defensiveLaneWeight(view, l.cell, l.distance, threat.distance));
        }
        return gain;
    };
    const receivers = (map?.receivers ?? []).filter(r => r.advanced || r.scoringReach);
    const passTargets = receivers.filter(r => {
        const range = historicalPassRange(threat.carrierCell, r.cell);
        return range !== null && !(view.weather === 'blizzard' && (range === 'long' || range === 'bomb'));
    });
    const interceptors = (v, at) => interceptionCandidates(threat.carrierCell, at, carrier.side, v.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth).length > 0;
    const passBefore = new Map(passTargets.map(r => [r.player, interceptors(view, r.cell)]));
    const receiverGain = (v) => {
        let mark = 0, pass = 0;
        for (const r of receivers) {
            const after = zones(v, v.side, r.cell) > 0;
            if (r.marked && !after && r.scoringReach)
                return null;
            mark += (Number(after) - Number(r.marked)) * (r.scoringReach ? 2 : 1);
        }
        for (const r of passTargets)
            pass += (Number(interceptors(v, r.cell)) - Number(passBefore.get(r.player))) * (r.scoringReach ? 2 : 1);
        return { mark, pass };
    };
    const relevant = new Set([...neighbors(threat.carrierCell), ...threat.forwardCells, ...threat.forwardCells.flatMap(c => neighbors(c)), ...lanes.flatMap(l => [l.cell, ...neighbors(l.cell)]), ...receivers.flatMap(r => neighbors(r.cell)), ...passTargets.flatMap(r => { const seen = new Set([threat.carrierCell]); let front = [threat.carrierCell]; const [x, y] = coords(threat.carrierCell), [u, w] = coords(r.cell); for (let i = 0; i < Math.max(Math.abs(x - u), Math.abs(y - w)) + 2; i++) {
            const next = [];
            for (const at of front)
                for (const to of neighbors(at)) {
                    if (seen.has(to))
                        continue;
                    const [a, b] = coords(to);
                    if (a < Math.min(x, u) - 2 || a > Math.max(x, u) + 2 || b < Math.min(y, w) - 2 || b > Math.max(y, w) + 2)
                        continue;
                    seen.add(to);
                    next.push(to);
                }
            front = next;
        } return [...seen]; })]);
    const movers = units.filter(p => canAffectLocalDefense(p, relevant));
    let bestBlitz;
    let preparation;
    let best;
    let certainLocal;
    let receiverMove;
    let screen;
    for (let i = 0; i < movers.length; i++) {
        const p = movers[i];
        if (budget.remaining < 2) {
            truncated = true;
            break;
        }
        const local = new SearchBudget(Math.max(1, Math.floor(budget.remaining / (movers.length - i) / 2)));
        const paths = findPaths(view, p.id, local, true, 'local');
        for (let n = 0; n < local.used; n++)
            budget.take();
        truncated ||= paths.exhausted;
        for (const path of paths.paths) {
            if (!budget.take()) {
                truncated = true;
                break;
            }
            if (path.success < 0.75 || !path.steps.length)
                continue;
            // Only changes to local coverage or carrier contact can improve this policy.
            if (!relevant.has(path.destination) && !relevant.has(p.cell))
                continue;
            const projected = { ...view, players: view.players.map(q => q.id === p.id ? { ...q, cell: path.destination, status: 'standing' } : q) };
            if (path.steps.length > 0 && !view.used.includes('blitz') && carrier.status === 'standing' && path.spent < p.player.profile.ma && neighbors(path.destination).includes(threat.carrierCell)) {
                const actor = projected.players.find(q => q.id === p.id);
                const odds = carrierBlockOdds(projected, actor, carrier);
                const success = path.success * odds.success, turnover = 1 - path.success + path.success * odds.turnover;
                if (success >= strategy.attackMinimum && turnover <= maximumTurnover + 1e-9 && (!bestBlitz || betterAttack({ success, turnover }, bestBlitz)))
                    bestBlitz = { kind: 'blitz', intention: 'ATTACK_CARRIER', path, target: carrier.id, success, turnover };
            }
            const delta = coverage(projected) - base;
            const contact = Number(neighbors(path.destination).includes(threat.carrierCell)) - Number(p.status === 'standing' && neighbors(p.cell).includes(threat.carrierCell));
            if (delta < 0 || contact < 0 && delta === 0)
                continue;
            const depthGain = screenGain(projected);
            if (depthGain === -Infinity)
                continue;
            const rg = receiverGain(projected);
            if (!rg)
                continue;
            const receiverValue = rg.mark * (!urgent && tactic ? 0.5 + tactic.parameters.marking / 100 : 1) + rg.pass;
            if (path.success === 1 && contact >= 0 && rg.mark >= 0 && rg.pass >= 0 && receiverValue > 0 && (!receiverMove || receiverValue > receiverMove.gain))
                receiverMove = { kind: 'move', intention: rg.mark > 0 ? 'MARK_RECEIVER' : 'COVER_PASS', path, gain: receiverValue };
            if (path.success === 1 && depthGain > 0 && contact >= 0 && (!screen || depthGain > screen.gain))
                screen = { kind: 'move', intention: 'BUILD_SCREEN', path, gain: depthGain };
            if (allowSupport && path.success === 1 && contact >= 0 && budget.remaining >= 8 && carrier.status === 'standing' && neighbors(path.destination).includes(threat.carrierCell)) {
                for (const attacker of attackers) {
                    if (attacker.id === p.id)
                        continue;
                    if (!budget.take())
                        break;
                    let before = baselineOdds.get(attacker.id);
                    if (!before) {
                        before = carrierBlockOdds(view, attacker, carrier);
                        baselineOdds.set(attacker.id, before);
                    }
                    const after = carrierBlockOdds(projected, attacker, carrier);
                    if (after.success < strategy.attackMinimum || after.turnover > maximumTurnover + 1e-9 || after.success <= before.success || after.turnover > before.turnover)
                        continue;
                    const gain = after.success - before.success;
                    if (!preparation || gain > preparation.gain)
                        preparation = { kind: 'move', intention: 'SUPPORT_BLOCK', path, gain, supportFor: attacker.id };
                }
            }
            const gain = delta * 3 + (adjacent === 0 ? 2 : 1) * contact * (!urgent && tactic ? 0.5 + tactic.parameters.pressure / 100 : 1);
            if (gain <= 0)
                continue;
            const intention = threat.urgency === 'immediate' ? 'PREVENT_SCORE' : delta > 0 ? 'CONTAIN_ADVANCE' : 'PRESSURE_CARRIER';
            if (path.success === 1 && (!certainLocal || gain > certainLocal.gain))
                certainLocal = { kind: 'move', intention, path, gain };
            if (!best || gain * path.success > best.gain * best.path.success)
                best = { kind: 'move', intention, path, gain };
        }
    }
    const attack = bestBlock && bestBlitz ? (betterAttack(bestBlitz, bestBlock) ? bestBlitz : bestBlock) : bestBlock ?? bestBlitz;
    // Prefer certain positional improvements only outside urgent situations.
    if (positional && attack?.turnover !== 0) {
        const preferred = order === 'screen' ? screen ?? receiverMove : receiverMove ?? screen;
        if (preferred)
            return preferred;
    }
    return prioritizeDefense(urgent, protectLead, attack, certainLocal ?? best, receiverMove, screen, budget.remaining >= 8 ? preparation : undefined) ?? { kind: 'end', reason: truncated || !budget.remaining ? 'budget-exhausted' : 'no-useful-action' };
}
