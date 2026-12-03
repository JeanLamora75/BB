import { type Side, type Rng } from '../index.js';
export interface BlockPlayer {
    readonly id: number;
    readonly side: Side;
    readonly cell: number | null;
    readonly standing: boolean;
    readonly tackle: boolean;
    readonly strength: number;
    readonly skills: readonly number[];
}
export type BlockFace = 0 | 1 | 2 | 3 | 4;
export interface BlockPlan {
    readonly attackerStrength: number;
    readonly defenderStrength: number;
    readonly dice: 1 | 2 | 3;
    readonly chooser: Side;
    readonly offensive: readonly number[];
    readonly defensive: readonly number[];
}
export declare function eligibleAssists(players: readonly BlockPlayer[], actor: BlockPlayer, target: BlockPlayer): number[];
export declare function blockPlan(players: readonly BlockPlayer[], attacker: number, defender: number, offensive?: readonly number[], defensive?: readonly number[]): BlockPlan;
export declare function rollBlock(plan: BlockPlan, rng: Pick<Rng, 'block'>): readonly BlockFace[];
export declare function chooseBlock(plan: BlockPlan, faces: readonly BlockFace[], side: Side, index: number): BlockFace;
export interface BlockOutcome {
    readonly push: boolean;
    readonly attackerDown: boolean;
    readonly defenderDown: boolean;
    readonly turnover: boolean;
}
export declare function blockOutcome(face: BlockFace, aSkills: readonly number[], bSkills: readonly number[], use?: {
    attackerBlock?: boolean;
    defenderBlock?: boolean;
    defenderDodge?: boolean;
}): BlockOutcome;
