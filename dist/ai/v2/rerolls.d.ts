import type { Drive } from '../../match/drive.js';
import type { MatchContext } from '../paths.js';
export type RetryContextV2 = {
    failed: boolean;
    skill: boolean;
    team: boolean;
    stock: number;
    remaining: number;
    trailing: boolean;
    leading: boolean;
    chance: number;
    intention: string;
    ballAction: boolean;
    unactivated: number;
    check: string;
};
export declare function retryPolicyV2(c: RetryContextV2): 'decline' | 'skill' | 'team';
export declare function chooseRetryV2(d: Drive, intention: string, match?: MatchContext): "skill" | "team" | "decline";
