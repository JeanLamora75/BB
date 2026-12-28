import { type Side } from '../../index.js';
import type { Placement } from '../../match/drive.js';
type Setup = readonly [readonly Placement[], readonly Placement[]];
export declare function experimentalQuickSnap(setup: Setup, receiver: Side, landing: number | null): Placement[];
export declare function experimentalPerfectDefence(setup: Setup, kicker: Side, physical: Side, landing: number | null): readonly Placement[];
export {};
