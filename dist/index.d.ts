export declare const WIDTH = 26, HEIGHT = 15, CELLS = 390;
export declare function cell(x: number, y: number): number;
export declare function coords(i: number): readonly [number, number];
export declare function neighbors(i: number): readonly number[];
export type Side = 0 | 1;
export declare class Board {
    #private;
    occupant(i: number): number;
    zone(side: Side, i: number): number;
    set(id: number, side: Side, i: number, tackle: boolean): void;
    remove(id: number): void;
    assertConsistent(): void;
}
export declare const SKILLS: Readonly<{
    readonly Block: 0;
    readonly Dodge: 1;
    readonly SureHands: 2;
    readonly Pass: 3;
    readonly Catch: 4;
    readonly Sprint: 5;
    readonly Leap: 6;
    readonly Tackle: 7;
    readonly ThickSkull: 8;
    readonly Dauntless: 9;
    readonly Frenzy: 10;
}>;
export declare function skillMask(ids: readonly number[]): Uint32Array;
export declare function hasSkill(m: Uint32Array, id: number): boolean;
export interface Profile {
    readonly role: string;
    readonly ma: number;
    readonly st: number;
    readonly ag: number;
    readonly av: number;
    readonly cost: number;
    readonly skills: readonly number[];
}
export interface Player {
    readonly id: string;
    readonly profile: Profile;
}
export interface Team {
    readonly id: string;
    readonly name: string;
    readonly rerollCost: number;
    readonly players: readonly Player[];
}
export declare const TEAMS: readonly Team[];
export declare function instantiate(t: Team, side: Side): readonly Player[];
export declare const RNG_VERSION = "xoshiro128ss-v1";
export declare class Rng {
    #private;
    constructor(state: readonly number[]);
    static fromSeed(seed: number, stream: number): Rng;
    state(): number[];
    next(): number;
    uniform(n: number): number;
    die(n: number): number;
    block(): number;
}
type Value = string | number | boolean | null;
export interface Event {
    readonly seq: number;
    readonly version: 1;
    readonly type: string;
    readonly data: Readonly<Record<string, Value>>;
}
export declare class Journal {
    #private;
    append(type: string, data: Record<string, Value>): Event;
    snapshot(): readonly Event[];
}
export {};
