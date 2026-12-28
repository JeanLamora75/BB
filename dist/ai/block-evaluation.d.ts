import { type BlockFace } from '../match/block.js';
import { type TacticalView } from './paths.js';
export declare const blockPlayers: (v: TacticalView) => {
    id: number;
    side: import("../index.js").Side;
    cell: number | null;
    standing: boolean;
    tackle: boolean;
    strength: number;
    skills: readonly number[];
}[];
export declare function carrierLaneValue(v: TacticalView, target: number): number;
export declare function faceValue(v: TacticalView, a: number, b: number, f: BlockFace): number;
export declare function expectedBlock(v: TacticalView, a: number, b: number): number;
export declare function assistGain(v: TacticalView, id: number, to: number): number;
