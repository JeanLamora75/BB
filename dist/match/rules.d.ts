import { type Side } from '../index.js';
export declare function validateSetup(side: Side, available: number, cells: readonly number[]): void;
declare const WEATHER: readonly ["heat", "sun", "nice", "nice", "nice", "nice", "nice", "nice", "nice", "rain", "blizzard"];
export type Weather = typeof WEATHER[number];
export declare function weather(sum: number): Weather;
declare const KICK: readonly ["bribe", "riot", "perfect-defence", "high-kick", "cheering-fans", "changing-weather", "brilliant-coaching", "quick-snap", "blitz", "throw-rock", "pitch-invasion"];
export declare function kickoffEvent(sum: number): typeof KICK[number];
export declare function fame(own: number, other: number): 0 | 1 | 2;
export declare function validateTurnsPerHalf(n: number): number;
export declare function riotDelta(receivingTurns: number, roll?: number, turnsPerHalf?: number): 1 | -1;
export declare function agilitySuccess(ag: number, roll: number, modifier: number): boolean;
export declare function movementCheck(ag: number, originZones: number, destZones: number, spent: number, ma: number, sprint: boolean, w: Weather): {
    dodge: number | null;
    gfi: number | null;
};
export declare function kickScatter(side: Side, target: number, dx: number, dy: number, distance: number): number | null;
type Phase = 'setup' | 'turn' | 'half-time' | 'finished';
export declare class TurnClock {
    #private;
    readonly turnsPerHalf: number;
    constructor(firstReceiver: Side, turnsPerHalf?: number);
    get phase(): Phase;
    get half(): number;
    get turns(): readonly [number, number];
    get score(): readonly [number, number];
    get active(): Side | null;
    get receiver(): Side;
    static forProjection(half: number, active: Side, turns: readonly [number, number], score: readonly [number, number], limit: number): TurnClock;
    riot(roll?: number): void;
    beginDrive(receiver: Side): void;
    finish(touchdown?: Side): void;
    emptySetup(available: readonly [number, number]): void;
    secondHalf(): void;
}
export {};
