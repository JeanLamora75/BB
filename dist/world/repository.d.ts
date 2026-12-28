import type { Bounds, Point } from './camera.js';
export type Territory = Readonly<{
    id: string;
    name: string | null;
    surfaceIds: readonly string[];
}>;
export type Surface = Readonly<{
    id: string;
    territoryId: string;
    rings: readonly (readonly Point[])[];
}>;
export type RegionInput = Readonly<{
    regionId: string;
    name: string;
    territoryIds: readonly string[];
    viewBounds: Bounds | null;
    assetIds: readonly string[];
}>;
export type Region = RegionInput & Readonly<{
    surfaceIds: readonly string[];
    geometryBounds: Bounds;
}>;
export type DestinationInput = Readonly<{
    id: string;
    americanName: string;
    bbName: string;
    category: 'M' | 'V' | 'P' | 'L';
    territoryId: string;
    surfaceId: string;
    x: number;
    y: number;
}>;
export type Destination = DestinationInput & Readonly<{
    regionId: string;
}>;
export type RepositoryInput = Readonly<{
    territories: readonly Territory[];
    surfaces: readonly Surface[];
    regions: readonly RegionInput[];
    destinations: readonly DestinationInput[];
}>;
export declare function containsPoint(surface: Surface, p: Point): boolean;
export declare class WorldRepository {
    #private;
    constructor(input: RepositoryInput);
    getTerritory(id: string): Territory | undefined;
    getSurface(id: string): Surface | undefined;
    getRegion(id: string): Region | undefined;
    getDestination(id: string): Destination | undefined;
    getRegionForTerritory(id: string): Region | undefined;
    getRegions(): readonly Region[];
    getDestinations(): readonly Destination[];
    getDestinationsForRegion(id: string): readonly Destination[];
}
