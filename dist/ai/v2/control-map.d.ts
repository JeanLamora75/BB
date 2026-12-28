import { type TacticalMapInput } from './tactical-map.js';
import type { ReachMap } from './reach-map.js';
type Pair<T> = readonly [T, T];
export type Arrival = Readonly<{
    player: number;
    success: number;
}>;
export type ControlCell = Readonly<{
    at: number;
    occupant: number | null;
    control: 'free' | 'contested' | 'side0' | 'side1';
    presence: Pair<readonly number[]>;
    standing: Pair<readonly number[]>;
    influence: Pair<readonly number[]>;
    balance: number;
    arrivals: Pair<readonly Arrival[]>;
    unknown: Pair<readonly number[]>;
}>;
export type LocalBalance = Readonly<{
    player: number;
    allies: number;
    enemies: number;
    balance: number;
    isolated: boolean;
}>;
export type ControlMap = Readonly<{
    cells: readonly ControlCell[];
    players: readonly LocalBalance[];
    reachAvailable: Pair<boolean>;
    reachTruncated: Pair<boolean>;
}>;
export declare function buildControlMap(view: TacticalMapInput, reach?: Pair<ReachMap | null>, geometry?: Readonly<{
    cells: readonly import("./tactical-map.js").CellInfluence[];
    relations: readonly import("./tactical-map.js").PlayerRelations[];
    attackX: readonly [number, number];
}>): ControlMap;
export {};
