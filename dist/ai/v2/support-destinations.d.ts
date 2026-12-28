import { type TacticalView } from '../paths.js';
import type { DestinationCandidate, DestinationSet } from './destinations.js';
export type SupportRole = 'improve-block' | 'protect-carrier' | 'clear-carrier-lane' | 'mark-obstacle' | 'local-overload';
export type BlockChange = Readonly<{
    attacker: number;
    target: number;
    before: number;
    after: number;
}>;
export type SupportDestination = Readonly<{
    candidate: DestinationCandidate;
    roles: readonly SupportRole[];
    blockChanges: readonly BlockChange[];
    protectionGain: number;
    clearedForwardCell: number | null;
    newMarks: readonly number[];
    lostMarks: readonly number[];
    overloadGain: number;
}>;
export declare function classifySupportDestinations(view: TacticalView, set: DestinationSet): readonly SupportDestination[];
