import { type TacticalView } from '../paths.js';
type Unit = TacticalView['players'][number];
export declare function recoveryPriority(v: TacticalView, p: Unit, ball: number): number;
export declare function receiverReach(v: TacticalView, p: Unit): number;
export type TacticalRole = 'receiver' | 'thrower' | 'blocker' | 'blitzer' | 'runner' | 'support';
export declare function tacticalRole(p: Unit): TacticalRole;
export declare function tacticalFit(p: Unit): {
    role: TacticalRole;
    receiving: number;
    recovery: number;
    blocking: number;
    mobility: number;
};
export {};
