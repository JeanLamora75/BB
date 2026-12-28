import type { TacticalView } from './paths.js';
type Unit = TacticalView['players'][number];
export declare const DEFENSE_VERSION = "defense-v14";
export declare function defensiveGain(v: TacticalView, unit: Unit, carrier: Unit, to: number): {
    pressure: number;
    coverage: number;
    approach: number;
};
export {};
