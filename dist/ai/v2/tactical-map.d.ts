import { type Side } from '../../index.js';
import type { TacticalView } from '../paths.js';
type Unit = TacticalView['players'][number];
export type TacticalMapInput = Readonly<{
    players: readonly Pick<Unit, 'id' | 'side' | 'cell' | 'status'>[];
    side: Side;
    attackX: number;
}>;
export type CellInfluence = Readonly<{
    at: number;
    occupant: number | null;
    zones: readonly [readonly number[], readonly number[]];
}>;
export type PlayerRelations = Readonly<{
    player: number;
    adjacentAllies: readonly number[];
    adjacentEnemies: readonly number[];
    nearbyAllies: readonly number[];
    nearbyEnemies: readonly number[];
    markedBy: readonly number[];
}>;
export type TacticalMap = Readonly<{
    cells: readonly CellInfluence[];
    relations: readonly PlayerRelations[];
    attackX: readonly [number, number];
}>;
export declare function orientCell(at: number, attackX: number): number;
export declare function buildTacticalMap(view: TacticalMapInput): TacticalMap;
export {};
