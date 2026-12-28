import { type TacticalView } from '../paths.js';
import { type DestinationEntry } from './macro-actions.js';
import type { CollectiveRole } from './collective-plan.js';
export type Assignment = Readonly<{
    actor: number;
    role: CollectiveRole;
    destination: number;
    entry: DestinationEntry;
    fit: number;
    evidence: readonly string[];
}>;
export declare function rankAssignments(input: readonly Assignment[], limit: number): Readonly<{
    assignments: readonly Readonly<{
        actor: number;
        role: CollectiveRole;
        destination: number;
        entry: DestinationEntry;
        fit: number;
        evidence: readonly string[];
    }>[];
    available: number;
    omitted: number;
    actorsSelected: number;
    rolesSelected: number;
}>;
export declare function generateCollectiveAssignments(view: TacticalView, entries: readonly DestinationEntry[], limit?: number): Readonly<{
    assignments: readonly Readonly<{
        actor: number;
        role: CollectiveRole;
        destination: number;
        entry: DestinationEntry;
        fit: number;
        evidence: readonly string[];
    }>[];
    available: number;
    omitted: number;
    actorsSelected: number;
    rolesSelected: number;
}>;
