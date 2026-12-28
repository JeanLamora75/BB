export function strategicPolicy(c) {
    const last = c.turnsRemaining === 1, late = c.turnsRemaining !== null && c.turnsRemaining <= 2;
    const trailing = c.scoreMargin !== null && c.scoreMargin < 0, leading = c.scoreMargin !== null && c.scoreMargin > 0;
    return { accelerate: last || late && trailing, scoreMinimum: last ? 0.25 : late && trailing ? 1 / 3 : 0.5,
        advanceMinimum: late && trailing ? 1 / 3 : leading && !last ? 2 / 3 : 0.5,
        recoveryMinimum: late && trailing ? 1 / 3 : 0.5,
        attackMinimum: late && trailing ? 1 / 3 : 0.5,
        turnoverMaximum: late && trailing ? 1 / 3 : 1 / 6,
        allowPreparation: !last && !(late && trailing) };
}
