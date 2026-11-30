import { type Side } from '../index.js';
export interface PushPlayer {
    readonly id: number;
    readonly side: Side;
    readonly cell: number;
    readonly standing: boolean;
}
export interface PushSquare {
    readonly x: number;
    readonly y: number;
    readonly cell: number | null;
}
export interface PushStep {
    readonly id: number;
    readonly from: number;
    readonly to: number | null;
    readonly exit: PushSquare | null;
}
export interface PushPlan {
    readonly steps: readonly PushStep[];
    readonly follow: PushStep | null;
    readonly bounce: readonly number[];
    readonly crowdBall: readonly PushSquare[];
}
export declare function pushSquares(from: number, target: number): readonly PushSquare[];
export declare function legalPushSquares(from: number, target: number, players: readonly PushPlayer[]): readonly PushSquare[];
export declare function planPush(players: readonly PushPlayer[], attacker: number, defender: number, choices: readonly number[], follow: boolean, looseBall?: number | null, carrier?: number | null): PushPlan;
