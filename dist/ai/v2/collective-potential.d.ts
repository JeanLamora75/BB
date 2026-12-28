import { type Side } from '../../index.js';
import { type TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare function collectivePotential(view: TacticalView, snapshot?: Snapshot | null, bribes?: readonly [number, number]): Readonly<{
    teams: readonly [Readonly<{
        readonly side: Side;
        readonly horizon: "current-turn" | "projected-next-turn";
        readonly onField: number;
        readonly standing: number;
        readonly numericalBalance: number;
        readonly mobility: readonly Readonly<{
            player: number;
            destinations: number;
            certainDestinations: number;
            forwardDestinations: number;
            unmarkedDestinations: number;
            unknownCells: number;
        }>[] | null;
        readonly mobilityCoverage: "unavailable" | "partial" | "searched";
        readonly local: readonly Readonly<{
            player: number;
            allies: number;
            enemies: number;
            balance: number;
        }>[];
        readonly blocks: readonly Readonly<{
            attacker: number;
            target: number;
            signedDice: number;
        }>[] | null;
        readonly receivers: readonly Readonly<{
            player: number;
            depthGain: number;
            enemyZones: number;
            passRange: import("../../match/pass.js").PassRange | null;
            handoffAdjacent: boolean;
        }>[];
        readonly resources: Readonly<{
            blitz: boolean;
            pass: boolean;
            handoff: boolean;
            foul: boolean;
            teamReroll: boolean;
            bribes: number | null;
        }> | null;
        readonly bribes: number | null;
        readonly eligibleActors: number | null;
    }>, Readonly<{
        readonly side: Side;
        readonly horizon: "current-turn" | "projected-next-turn";
        readonly onField: number;
        readonly standing: number;
        readonly numericalBalance: number;
        readonly mobility: readonly Readonly<{
            player: number;
            destinations: number;
            certainDestinations: number;
            forwardDestinations: number;
            unmarkedDestinations: number;
            unknownCells: number;
        }>[] | null;
        readonly mobilityCoverage: "unavailable" | "partial" | "searched";
        readonly local: readonly Readonly<{
            player: number;
            allies: number;
            enemies: number;
            balance: number;
        }>[];
        readonly blocks: readonly Readonly<{
            attacker: number;
            target: number;
            signedDice: number;
        }>[] | null;
        readonly receivers: readonly Readonly<{
            player: number;
            depthGain: number;
            enemyZones: number;
            passRange: import("../../match/pass.js").PassRange | null;
            handoffAdjacent: boolean;
        }>[];
        readonly resources: Readonly<{
            blitz: boolean;
            pass: boolean;
            handoff: boolean;
            foul: boolean;
            teamReroll: boolean;
            bribes: number | null;
        }> | null;
        readonly bribes: number | null;
        readonly eligibleActors: number | null;
    }>];
}>;
export {};
