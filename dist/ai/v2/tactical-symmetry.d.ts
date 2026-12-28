import type { TacticalMap, TacticalMapInput } from './tactical-map.js';
export type PitchSymmetry = Readonly<{
    longitudinal: boolean;
    transverse: boolean;
    swapSides: boolean;
}>;
export declare function mirrorCell(at: number, s: PitchSymmetry): number;
export declare function mirrorGeometryInput(view: TacticalMapInput, s: PitchSymmetry): TacticalMapInput;
export declare function mirrorGeometry(map: TacticalMap, s: PitchSymmetry): TacticalMap;
export declare function canonicalGeometry(view: TacticalMapInput): {
    key: string;
    input: TacticalMapInput;
    transform: PitchSymmetry;
};
