// V4 A1: autonomous BB2016 state foundation. No BB runtime imports.
export type Side = 0 | 1;
export type Position = Readonly<{ x: number; y: number }>;
export type Posture = "standing" | "prone" | "stunned";
export type Player = Readonly<{
  id: string; side: Side; position: Position | null; posture: Posture;
  ma: number; st: number; ag: number; av: number;
  skills: readonly string[]; used: boolean;
  distracted?: boolean;
  boneHeadActive?: boolean; reallyStupidActive?: boolean; rooted?: boolean; bloodLustActive?: boolean;
  usedSkills?: readonly string[];
  /** Native roster metadata, not inferred from the presence of Blood Lust. */
  rosterType?: string; rosterTeam?: string; journeyman?: boolean; mercenary?: boolean; starPlayer?: boolean; experience?: number;
  /** Retained native D68 casualty codes, in event order (league recording mode). */
  casualtyDice?: readonly number[];
  settledCasualties?: number;
  nigglingInjuries?: number;
  rosterCharacteristics?: Readonly<{ma:number;st:number;ag:number;av:number}>;
  availability?: "reserve" | "ko" | "cas" | "sentOff" | "missNext" | "dead";
}>;
export const hasNoHands=(p:Player)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()==="nohands");
export type Ball =
  | Readonly<{ kind: "loose"; position: Position }>
  | Readonly<{ kind: "carried"; playerId: string }>
  | Readonly<{ kind: "offPitch" }>;
export type MatchState = Readonly<{
  width: number; height: number; half: 1 | 2;
  activeSide: Side; turns: readonly [number, number];
  score: readonly [number, number]; rerolls: readonly [number, number];
  players: readonly Player[]; ball: Ball;
  /** Opt into unaggregated casualty records for persistent match execution. */
  recordCasualtyDetails?: boolean;
  igor?: readonly [number,number];
  apothecaries?: readonly [number,number];
  bribes?: readonly [number,number];
}>;
export function onPitch(s: Pick<MatchState, "width" | "height">, p: Position): boolean {
  return Number.isInteger(p.x) && Number.isInteger(p.y) &&
    p.x >= 0 && p.x < s.width && p.y >= 0 && p.y < s.height;
}
export function assertState(s: MatchState): void {
  if (!Number.isSafeInteger(s.width) || !Number.isSafeInteger(s.height) ||
      s.width < 1 || s.height < 1) throw new Error("invalid pitch");
  if ((s.half !== 1 && s.half !== 2) || (s.activeSide !== 0 && s.activeSide !== 1))
    throw new Error("invalid match phase");
  for (const n of [...s.turns, ...s.score, ...s.rerolls])
    if (!Number.isSafeInteger(n) || n < 0) throw new Error("invalid counter");
  if (s.turns.some(n => n > 8)) throw new Error("invalid turn");
  const ids = new Set<string>(), squares = new Set<string>();
  for (const p of s.players) {
    if (!p.id || ids.has(p.id)) throw new Error("duplicate or empty player id");
    ids.add(p.id);
    if (p.side !== 0 && p.side !== 1) throw new Error("invalid side");
    if (p.availability && p.position !== null) throw new Error("unavailable player on pitch");
    if (p.position !== null) {
      if (!onPitch(s, p.position)) throw new Error("player outside pitch");
      const key = p.position.x + ":" + p.position.y;
      if (squares.has(key)) throw new Error("occupied square");
      squares.add(key);
    }
  }
  if (s.ball.kind === "loose" && !onPitch(s, s.ball.position))
    throw new Error("ball outside pitch");
  if (s.ball.kind === "carried") {
    const id = s.ball.playerId;
    const p = s.players.find(p => p.id === id);
    if (!p || p.position === null || p.posture !== "standing")
      throw new Error("invalid carrier");
  }
}
// Explicit RNG state: projections can use independent streams without mutating real play.
export type RandomStep = Readonly<{ seed: number; value: number }>;
export function nextRandom(seed: number): RandomStep {
  if (!Number.isInteger(seed) || seed < 1 || seed > 0xffffffff)
    throw new Error("seed must be nonzero uint32");
  let x = seed >>> 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  return { seed: x >>> 0, value: x >>> 0 };
}
export function rollD6(seed: number): RandomStep {
  // xorshift32 produces 1..2^32-1; reject the three surplus values.
  for (;;) {
    const r = nextRandom(seed);
    seed = r.seed;
    if (r.value <= 4294967292) return { seed, value: (r.value - 1) % 6 + 1 };
  }
}
