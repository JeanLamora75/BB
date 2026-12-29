import { assignTacticalMissions } from './tactical-missions.js';
import { blockDistribution } from './combat-odds.js';
import { coords } from '../../index.js';
import { eligible, zones, SearchBudget } from '../paths.js';
import { DecisionPathCache } from './path-cache.js';
import { TacticalSnapshotSession } from './tactical-snapshot.js';
import { buildDestinationPool } from './destination-pool.js';
import { buildMacroPool } from './macro-pool.js';
import { macroContext, validMacroPath } from './macro-actions.js';
export function fallbackPressureRelief(success, progress, originZones, destinationZones, protectors) {
    const relief = originZones - destinationZones;
    return success >= 0.9 && relief > 0 && progress >= -2 ? success * (10 + 4 * relief + Math.min(3, protectors)) : 0;
}
export function tacticalFallback(view, scope, bribes) {
    if (macroContext(view) !== 'normal' || !scope.take('states'))
        return null;
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const anchor = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    // Preserve a bounded independent movement search if classification fails.
    const direct = scope.child({ paths: Math.ceil(scope.remaining('paths') / 2), checks: Math.ceil(scope.remaining('checks') / 3), candidates: Math.ceil(scope.remaining('candidates') / 3) });
    try {
        const budget = new SearchBudget(scope.remaining('paths'));
        const snapshot = (() => { try {
            return new TacticalSnapshotSession(view, budget, scope).snapshot(anchor);
        }
        finally {
            if (!scope.take('paths', budget.used))
                throw new Error('Fallback path allowance exceeded');
        } })();
        const limit = Math.min(32, scope.remaining('candidates'), scope.remaining('checks'));
        if (!limit)
            return directFallbackMovement(view, direct);
        // Count retained destinations and macros, not upstream scans.
        const destinationScope = scope?.child({ candidates: Math.floor(scope.remaining('candidates') / 3), checks: Math.floor(scope.remaining('checks') / 3) });
        const destinations = (() => { try {
            return buildDestinationPool(view, snapshot, limit, destinationScope, true);
        }
        finally {
            destinationScope?.close();
        } })();
        // Preserve at least one ranking check whenever any checks remain.
        const generation = scope.child({ candidates: scope.remaining('candidates'), checks: Math.max(0, scope.remaining('checks') - Math.max(1, Math.min(limit, Math.ceil(scope.remaining('checks') / 3)))) });
        const pool = (() => { try {
            return buildMacroPool(view, destinations, limit, bribes, limit, generation);
        }
        finally {
            generation.close();
        } })();
        return rankFallbackActions(view, scope, snapshot, pool.actions) ?? directFallbackMovement(view, direct);
    }
    finally {
        direct.close();
    }
}
// Independent legal movement generation: no destination admission or macro-family
// quota can hide a useful path. Never invent a path or force end-turn.
export function directFallbackMovement(view, scope, wallets) {
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const anchor = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    const actors = view.players.filter(p => eligible(view, p)).sort((a, b) => (anchor === null ? 0 : distance(a.cell, anchor) - distance(b.cell, anchor)) || a.id - b.id);
    const enemy = view.side === 0 ? 1 : 0;
    // Preserve fallback checks for path ranking and legal validation.
    const missionScope = scope.child({ checks: Math.floor(scope.remaining('checks') / 8) });
    const missions = (() => { try {
        return assignTacticalMissions(view, missionScope);
    }
    finally {
        missionScope.close();
    } })();
    const targetsFor = (id) => missions.get(id) ?? [];
    const cache = new DecisionPathCache(scope);
    let best = null, value = 0;
    for (let pass = 0; pass < (wallets ? 2 : 1); pass++) {
        if (pass === 1 && best !== null)
            break;
        for (let i = 0; i < actors.length; i++) {
            const actor = actors[i], origin = actor.cell;
            const remaining = actors.length - i;
            const individual = wallets && pass === 0 ? wallets.individual(actor.id, { paths: Number.MAX_SAFE_INTEGER, checks: Number.MAX_SAFE_INTEGER, candidates: Number.MAX_SAFE_INTEGER }) : scope.child({ paths: Math.ceil(scope.remaining('paths') / remaining), checks: Math.ceil(scope.remaining('checks') / remaining), candidates: Math.ceil(scope.remaining('candidates') / remaining) });
            try {
                const local = new SearchBudget(individual.remaining('paths'));
                const targets = targetsFor(actor.id);
                const result = cache.search(view, actor.id, local, false, 'support', targets);
                if (!individual.take('paths', local.used))
                    throw new Error('Direct fallback path allowance exceeded');
                // Cheap scoring first, retain only the strongest candidate per tactical role.
                const shortlist = new Map();
                for (const path of result.paths) {
                    if (individual.remaining('checks') <= 1 || !individual.take('checks'))
                        break;
                    const td = path.hasBall && coords(path.destination)[0] === view.attackX;
                    const recover = ball.kind === 'loose' && path.hasBall;
                    const stand = path.steps.some(s => s.kind === 'stand');
                    const progress = Math.abs(coords(origin)[0] - view.attackX) - Math.abs(coords(path.destination)[0] - view.attackX);
                    const safe = path.success >= .9 && zones(view, enemy, path.destination) === 0;
                    const missionSafe = path.success >= .9 && (safe || holder?.side !== view.side && targets.includes(path.destination) && zones(view, enemy, path.destination) <= 1);
                    const approach = anchor === null ? 0 : distance(origin, anchor) - distance(path.destination, anchor);
                    const relief = zones(view, enemy, origin) - zones(view, enemy, path.destination);
                    const missionGain = targets.length ? Math.min(...targets.map(t => distance(origin, t))) - Math.min(...targets.map(t => distance(path.destination, t))) : 0;
                    const score = td ? 100 * path.success : recover ? 80 * path.success : path.hasBall && path.success >= .9 && progress > 0 ? 30 + progress : path.hasBall ? fallbackPressureRelief(path.success, progress, zones(view, enemy, origin), zones(view, enemy, path.destination), 0) : missionSafe && missionGain > 0 ? 5 + missionGain : safe && approach > 0 ? 3 + approach + (holder?.side === view.side && anchor !== null && distance(path.destination, anchor) <= 2 ? 4 : 0) : safe && relief > 0 ? 2 + relief : safe && stand ? 2 : 0;
                    if (score <= 0)
                        continue;
                    const outcomes = [];
                    if (stand)
                        outcomes.push('stand');
                    if (recover)
                        outcomes.push('recover');
                    if (td)
                        outcomes.push('touchdown');
                    const role = td ? 'touchdown' : recover ? 'recover' : path.hasBall ? 'carrier' : missionGain > 0 ? 'mission' : relief > 0 ? 'relief' : stand ? 'stand' : 'support';
                    const prior = shortlist.get(role);
                    if (!prior || score > prior.score || score === prior.score && (path.success > prior.path.success || path.success === prior.path.success && path.spent < prior.path.spent))
                        shortlist.set(role, { path, score, outcomes });
                }
                for (const { path, score, outcomes } of [...shortlist.values()].sort((a, b) => b.score - a.score || b.path.success - a.path.success || a.path.spent - b.path.spent)) {
                    if (score <= value)
                        break;
                    if (!individual.take('checks'))
                        break;
                    if (!validMacroPath(view, path))
                        continue;
                    if (!individual.take('candidates'))
                        break;
                    best = Object.freeze({ kind: 'move', player: actor.id, path, movementCost: path.spent, movementSuccess: path.success, destination: null, searchTruncated: result.exhausted, terminalCost: 0, resource: null, outcomes: Object.freeze(outcomes) });
                    value = score;
                    break;
                }
            }
            finally {
                individual.close();
            }
        }
    }
    return best;
}
// Ranking supplied legal candidates separately permits deterministic tactical fixtures.
export function rankFallbackActions(view, scope, snapshot, actions) {
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const anchor = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    const active = actions.filter(a => a.kind !== 'end-turn');
    const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    // Score high-priority candidates first if ranking itself is truncated.
    const priority = (a) => a.kind === 'move' && a.outcomes.includes('touchdown') ? 0 : a.kind === 'move' && a.outcomes.includes('recover') ? 1 : ('target' in a && holder && holder.side !== view.side && a.target === holder.id) ? 2 : a.path.hasBall ? 3 : 4;
    const ranked = [...active].sort((a, b) => priority(a) - priority(b) || b.path.success - a.path.success).flatMap(a => {
        const entry = a.destination, actor = view.players.find(p => p.id === a.player);
        if (!actor || actor.cell === null)
            return [];
        const p = a.path.success;
        if (!scope.take('checks'))
            return [];
        let value = 0;
        if (a.kind === 'move' && a.outcomes.includes('touchdown'))
            value = 100 * p;
        else if (a.kind === 'move' && a.outcomes.includes('recover'))
            value = 80 * p;
        else if (a.kind === 'move' && a.path.hasBall && entry && entry.candidate.progress > 0 && p >= 0.9)
            value = 30 * p + entry.candidate.progress;
        else if (a.kind === 'move' && p >= 0.9) {
            if (a.path.hasBall && entry?.carrier) {
                const c = entry.carrier;
                value = Math.max(value, fallbackPressureRelief(p, entry.candidate.progress, c.originZones, c.destinationZones, c.nearbyProtectors.length));
            }
            if (!a.path.hasBall && entry?.support) {
                const improvement = Math.max(0, ...entry.support.blockChanges.map(b => b.after - b.before));
                if (improvement > 0 && entry.support.protectionGain >= 0)
                    value = Math.max(value, p * (8 + 3 * improvement));
            }
            if (entry?.support?.roles.some(r => r === 'protect-carrier' || r === 'clear-carrier-lane'))
                value = Math.max(value, 12 * p);
            if (entry?.defense?.roles.some(r => r === 'pressure-carrier' || r === 'mark-receiver' || r === 'screen'))
                value = Math.max(value, 10 * p);
            if (ball.kind === 'loose' && anchor !== null && distance(a.path.destination, anchor) < distance(actor.cell, anchor))
                value = Math.max(value, 9 * p);
            if (holder?.cell != null && holder.side !== view.side && distance(a.path.destination, holder.cell) < distance(actor.cell, holder.cell) && entry?.candidate.enemyZones === 0)
                value = Math.max(value, 6 * p);
            if (a.outcomes.includes('stand') && !a.path.hasBall)
                value = Math.max(value, 5 * p);
            if (!a.path.hasBall && holder?.cell != null && holder.side === view.side && distance(a.path.destination, holder.cell) < distance(actor.cell, holder.cell) && entry?.candidate.enemyZones === 0)
                value = Math.max(value, (distance(a.path.destination, holder.cell) <= 2 ? 7 : 3) * p);
        }
        else if ((a.kind === 'block' || a.kind === 'blitz') && 'plan' in a && 'terminalGfiSuccessWithoutReroll' in a) {
            const target = view.players.find(t => t.id === a.target);
            if (target && target.cell !== null && !a.path.hasBall) {
                const odds = blockDistribution(a.plan, actor.player.profile.skills, target.player.profile.skills, view.side);
                const knock = odds.attackerChooses ? odds.safeKnockdown.maximum : odds.safeKnockdown.minimum;
                const risk = odds.attackerChooses ? odds.turnover.minimum : odds.turnover.maximum;
                const approach = p * a.terminalGfiSuccessWithoutReroll;
                const turnover = 1 - approach + approach * risk;
                const attacksCarrier = ball.kind === 'held' && ball.player === target.id;
                const nearBall = anchor !== null && distance(target.cell, anchor) <= 2;
                const opensLane = holder?.cell != null && holder.side === view.side && nearBall && Math.abs(coords(target.cell)[0] - view.attackX) < Math.abs(coords(holder.cell)[0] - view.attackX);
                if (turnover <= (attacksCarrier ? 0.35 : 0.18))
                    value = approach * knock * (attacksCarrier ? 65 : opensLane ? 32 : nearBall ? 24 : 12) - 20 * turnover - (a.kind === 'blitz' && !attacksCarrier ? 3 : 0);
            }
        }
        else if ((a.kind === 'pass' || a.kind === 'handoff') && 'receiverZones' in a && 'interceptors' in a) {
            const receiver = view.players.find(t => t.id === a.target);
            if (receiver && receiver.cell !== null && a.path.hasBall && a.receiverZones === 0 && a.interceptors.length === 0) {
                const gain = Math.abs(coords(a.path.destination)[0] - view.attackX) - Math.abs(coords(receiver.cell)[0] - view.attackX);
                // Conservative ranking proxy, not a calibrated transfer probability.
                const enemy = view.side === 0 ? 1 : 0;
                const originZones = snapshot.geometry.cells[a.path.destination].zones[enemy].length;
                const protective = gain >= -1 && originZones > 0 && !a.receiverActivated;
                if ((gain > 0 || protective) && p >= 0.9 && (!a.receiverActivated || coords(receiver.cell)[0] === view.attackX)) {
                    const quality = a.kind === 'handoff' ? 0.8 : ('passThreshold' in a && typeof a.passThreshold === 'number' ? Math.max(0, Math.min(1, (7 - a.passThreshold) / 6)) * 0.8 : 0);
                    if (quality >= 0.6)
                        value = p * quality * (coords(receiver.cell)[0] === view.attackX ? 90 : gain > 0 ? 18 + gain : 10 + Math.min(3, originZones) * 3);
                }
            }
        }
        return value > 0 ? [{ action: a, value }] : [];
    });
    ranked.sort((a, b) => b.value - a.value);
    return ranked[0]?.action ?? null;
}
