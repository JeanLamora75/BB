import { kickoffEvent, weather } from './rules.js';
function winners(a, b) { return [Number(a >= b), Number(b >= a)]; }
export function resolveKickEffect(sum, c, rng) {
    const event = kickoffEvent(sum);
    switch (event) {
        case 'bribe': return { kind: 'bribe', amount: [1, 1] };
        case 'riot': return { kind: 'riot', roll: c.receivingTurns === 0 || c.receivingTurns >= (c.turnsPerHalf ?? 8) - 1 ? 0 : rng.die(6) };
        case 'perfect-defence':
        case 'high-kick':
        case 'quick-snap':
        case 'blitz': return { kind: event };
        case 'cheering-fans':
        case 'brilliant-coaching': {
            const rolls = [rng.die(3), rng.die(3)];
            const staff = event === 'cheering-fans' ? c.cheerleaders : c.assistants;
            return { kind: 'extra-reroll', rolls, amount: winners(rolls[0] + c.fame[0] + staff[0], rolls[1] + c.fame[1] + staff[1]) };
        }
        case 'changing-weather': {
            const rolls = [rng.die(6), rng.die(6)];
            const w = weather(rolls[0] + rolls[1]);
            return { kind: 'weather', weather: w, gust: w === 'nice', rolls };
        }
        case 'throw-rock': {
            const rolls = [rng.die(6), rng.die(6)];
            const wins = winners(rolls[0] + c.fame[0], rolls[1] + c.fame[1]);
            const targets = [];
            for (const side of [0, 1]) {
                const opponents = c.onPitch[(1 - side)];
                if (wins[side] && opponents.length)
                    targets.push({ id: opponents[rng.uniform(opponents.length)], injury: [rng.die(6), rng.die(6)] });
            }
            return { kind: 'rock', targets, rolls };
        }
        case 'pitch-invasion': {
            const rolls = [], targets = [];
            for (const side of [0, 1])
                for (const id of c.onPitch[(1 - side)]) {
                    const roll = rng.die(6);
                    rolls.push({ id, roll });
                    if (roll !== 1 && roll + c.fame[side] >= 6)
                        targets.push(id);
                }
            return { kind: 'invasion', targets, rolls };
        }
    }
}
export function recoveryAtRestart(ko, onPitch, w, rng) {
    const heat = w === 'heat' ? onPitch.map(id => ({ id, roll: rng.die(6) })) : [];
    const recovery = ko.map(id => ({ id, roll: rng.die(6) }));
    return { heat, recovery, unavailable: heat.filter(p => p.roll === 1).map(p => p.id), returned: recovery.filter(p => p.roll >= 4).map(p => p.id) };
}
