import { type TacticalView } from './paths.js';
type Unit = TacticalView['players'][number];
export declare const OFFENSE_VERSION = "offense-v10";
export declare const OFFENSE_EXPERIMENT: Readonly<{
    urgency: true;
    protection: true;
    carrierQuota: true;
    support: true;
}>;
export declare const skillChance: (chance: number, skill: boolean) => number;
export declare function offensiveUrgency(v: TacticalView): {
    remaining: number;
    progress: number;
    risk: number;
};
export declare function supportPosition(v: TacticalView, carrier: Unit, at: number, supportId?: number): number;
export declare function carrierThreat(v: TacticalView, at: number): boolean;
export declare function carrierSafety(v: TacticalView, unit: Unit, at: number): number;
export declare function receivingPosition(v: TacticalView, unit: Unit, carrier: Unit, at: number): number;
/** Marginal lateral preference in the team's attacking orientation. */
export declare function offensiveLaneGain(v: TacticalView, from: number, to: number): number;
export {};
