import { type Side } from '../index.js';
import type { Drive, Action } from '../match/drive.js';
import type { TacticalContext } from './tactics.js';
export type MatchContext = {
    readonly half: number;
    readonly tactic?: TacticalContext;
    readonly turnsPerHalf?: number;
    readonly turns: readonly [number, number];
    readonly score: readonly [number, number];
};
export type TacticalView = ReturnType<Drive['tacticalView']> & {
    readonly match?: MatchContext;
    readonly v2Tactic?: TacticalContext;
};
type Unit = TacticalView['players'][number];
export type MoveStep = {
    kind: 'stand';
} | {
    kind: 'step' | 'leap';
    to: number;
};
export type Path = {
    player: number;
    destination: number;
    steps: readonly MoveStep[];
    spent: number;
    success: number;
    hasBall: boolean;
};
export type PathResult = {
    paths: readonly Path[];
    expanded: number;
    exhausted: boolean;
};
export declare const AI_CONFIG: Readonly<{
    A: Readonly<{
        depth: 1;
        width: 1;
        budget: 250;
    }>;
    B: Readonly<{
        depth: 2;
        width: 4;
        budget: 1000;
    }>;
    C: Readonly<{
        depth: 3;
        width: 8;
        budget: 3000;
    }>;
}>;
export declare class SearchBudget {
    #private;
    readonly limit: number;
    constructor(limit: number);
    get used(): number;
    get remaining(): number;
    take(): boolean;
}
export declare function occupancy(v: TacticalView, at: number, ignore?: number): Readonly<{
    id: number;
    side: Side;
    player: import("../index.js").Player;
    cell: number | null;
    status: import("../match/drive.js").Status;
    spent: number;
    activated: boolean;
    dodgeUsed: boolean;
    leapUsed: boolean;
    stunnedThisTurn: boolean;
}> | undefined;
export declare function zones(v: TacticalView, side: Side, at: number): number;
export declare function eligible(v: TacticalView, p: Unit): boolean;
export type StartAction = {
    player: number;
    action: Action;
};
export declare function activationCandidates(v: TacticalView): StartAction[];
export declare function findPaths(v: TacticalView, id: number, budget: SearchBudget, conservative?: boolean, orientation?: 'objective' | 'local' | 'support', targets?: readonly number[]): PathResult;
export {};
