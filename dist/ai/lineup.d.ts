import { type Side, type Team } from '../index.js';
import type { Placement } from '../match/drive.js';
import { type TacticalContext } from './tactics.js';
export type SavedFormation = TacticalContext & {
    readonly starters: readonly {
        readonly player_id: string;
        readonly cell: number;
    }[];
    readonly substitutes: readonly string[];
};
export type MatchLineup = Readonly<{
    catalogVersion: string;
    offensive: SavedFormation;
    defensive: SavedFormation;
}>;
export declare function snapshotLineup(team: Team, lineup: MatchLineup): MatchLineup;
export declare function selectFormation(lineup: MatchLineup, side: Side, receiver: Side): SavedFormation;
export declare function lineupSetup(team: Team, formation: SavedFormation, available: readonly number[], side: Side, physical: Side): Placement[];
