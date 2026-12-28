/** TAC02: immutable decision preferences; never changes regulatory probabilities. */
export declare const TACTICAL_PARAMETERS: readonly ["aggression", "risk", "width", "depth", "protection", "passing", "pressure", "marking", "tempo", "cohesion"];
export type TacticalParameter = typeof TACTICAL_PARAMETERS[number];
export type TacticalParameters = Readonly<Record<Exclude<TacticalParameter, 'passing'>, number> & {
    passing: number | null;
}>;
export type TacticalContext = Readonly<{
    strategyId: string;
    preferredFlank: 'left' | 'right' | null;
    parameters: TacticalParameters;
}>;
export declare const TACTICAL_EVALUATION_VERSION = "tac02-v1";
export declare function coefficient(value: number | null): number;
export declare function createTacticalContext(input: TacticalContext): TacticalContext;
export declare function tacticalCoefficient(context: TacticalContext | undefined, key: TacticalParameter): number;
/** Higher risk tolerance reduces the cost of a possible turnover. */
export declare function turnoverCoefficient(context: TacticalContext | undefined): number;
