import type { TacticalView } from '../paths.js';

export type Possession = 'own' | 'enemy' | 'loose' | 'other';
export type TacticalContextV2 = Readonly<{
  view: TacticalView;
  possession: Possession;
  carrierId: number | null;
  turnsRemaining: number | null;
  scoreMargin: number | null;
}>;

export function analyzeContext(view: TacticalView): TacticalContextV2 {
  const ball = view.ball;
  const carrier = ball.kind === 'held'
    ? view.players.find(p => p.id === ball.player && p.cell !== null)
    : undefined;
  const opponent = view.side === 0 ? 1 : 0;
  const match = view.match;
  return {
    view,
    possession: carrier ? carrier.side === view.side ? 'own' : 'enemy'
      : ball.kind === 'loose' ? 'loose' : 'other',
    carrierId: carrier?.id ?? null,
    turnsRemaining: match && !view.bonus
      ? Math.max(0, (match.turnsPerHalf ?? 8) + 1 - match.turns[view.side])
      : null,
    scoreMargin: match ? match.score[view.side] - match.score[opponent] : null
  };
}

// Geometric lower bound in turns, not a guarantee of a legal route.
export function scoringHorizon(distance: number, currentMovement: number, futureMovement: number): number | null {
  if (![distance, currentMovement, futureMovement].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new RangeError('Horizon de touchdown invalide');
  if (distance === 0) return 0;
  if (distance <= currentMovement) return 1;
  if (futureMovement === 0) return null;
  return 1 + Math.ceil((distance - currentMovement) / futureMovement);
}
