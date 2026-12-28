import { type TacticalView, type Path } from './paths.js';
export declare const EVALUATION_VERSION = "tactical-v18";
export declare const WEIGHTS: Readonly<{
    touchdown: 1000;
    recovery: 180;
    progress: 6;
    protection: 5;
    pressure: 7;
    approach: 3;
    standing: 8;
    turnover: 90;
    movement: 0.25;
}>;
export declare function recoverySupport(v: TacticalView, id: number, at: number): number;
export declare function forwardLane(v: TacticalView, id: number, at: number): number;
export declare function contextualTurnoverCost(v: TacticalView, actorId: number): number;
export type Evaluation = {
    touchdown: number;
    recovery: number;
    progress: number;
    protection: number;
    receiving: number;
    pressure: number;
    coverage: number;
    assist: number;
    approach: number;
    standing: number;
    risk: number;
    movement: number;
    lane: number;
    total: number;
};
export declare function evaluatePath(v: TacticalView, p: Path): Evaluation;
export declare function rankPaths(v: TacticalView, paths: readonly Path[]): {
    path: Path;
    evaluation: Evaluation;
}[];
