import { type TacticalView } from './paths.js';
type Unit = TacticalView['players'][number];
export declare const OFFENSE_VERSION = "offense-v1";
export declare function supportPosition(v: TacticalView, carrier: Unit, at: number): number;
export declare function carrierSafety(v: TacticalView, unit: Unit, at: number): number;
export declare function receivingPosition(v: TacticalView, unit: Unit, carrier: Unit, at: number): number;
export {};
