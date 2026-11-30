import { type Rng } from '../index.js';
import { type Weather } from './rules.js';
type FlightEvent = {
    type: string;
    data: Record<string, number | string>;
};
type Flight = {
    kind: 'rest' | 'corner';
    cell: number;
    events: FlightEvent[];
};
export declare function catchThreshold(ag: number, zones: number, w: Weather, accurate?: boolean): number;
export declare function ballFlight(origin: number, rng: Pick<Rng, 'die' | 'uniform'>, exit?: readonly [number, number], observe?: (x: number, y: number) => void): Flight;
export declare function koReturns(roll: number): boolean;
export {};
