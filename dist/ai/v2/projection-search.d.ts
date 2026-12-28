import type { TurnClock } from '../../match/rules.js';
import type { Drive } from '../../match/drive.js';
export type ProjectionLimits = Readonly<{
    replays: number;
    drawsPerReplay: number;
    frontier: number;
    draws?: number;
}>;
export declare class ProjectionFrontier<T extends {
    mass: number;
}> {
    private heap;
    private sequence;
    get length(): number;
    private before;
    push(item: T): void;
    pop(): T | undefined;
    mass(): number;
}
export declare function exploreProjection<T>(source: Drive, run: (fork: Drive, clock?: TurnClock) => T, limits: ProjectionLimits, clockFactory?: () => TurnClock): Readonly<{
    outcomes: readonly {
        probability: number;
        result: T;
    }[];
    replays: number;
    draws: number;
    completedMass: number;
    omittedMass: number;
    frontierOmittedMass: number;
    drawOmittedMass: number;
    pendingMass: number;
    complete: boolean;
}>;
