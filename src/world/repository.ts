import type { Bounds, Point } from './camera.js';

export type Territory = Readonly<{ id: string; name: string | null; surfaceIds: readonly string[] }>;
export type Surface = Readonly<{ id: string; territoryId: string; rings: readonly (readonly Point[])[] }>;
export type RegionInput = Readonly<{ regionId: string; name: string; territoryIds: readonly string[]; viewBounds: Bounds | null; assetIds: readonly string[] }>;
export type Region = RegionInput & Readonly<{ surfaceIds: readonly string[]; geometryBounds: Bounds }>;
export type DestinationInput = Readonly<{ id: string; americanName: string; bbName: string; category: 'M' | 'V' | 'P' | 'L'; territoryId: string; surfaceId: string; x: number; y: number }>;
export type Destination = DestinationInput & Readonly<{ regionId: string }>;
export type RepositoryInput = Readonly<{ territories: readonly Territory[]; surfaces: readonly Surface[]; regions: readonly RegionInput[]; destinations: readonly DestinationInput[] }>;

function requireValid(value: unknown, message: string): asserts value {
  if (!value) throw new Error(`WorldRepository: ${message}`);
}
function index<T>(values: readonly T[], key: (value: T) => string): Map<string, T> {
  const result = new Map<string, T>();
  for (const value of values) {
    const id = key(value);
    requireValid(typeof id === 'string' && id.trim() !== '' && !result.has(id), `invalid or duplicate ID ${id}`);
    result.set(id, value);
  }
  return result;
}
function pointValid(p: Point): boolean {
  return Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 1448 && p.y >= 0 && p.y <= 1086;
}
function boundsValid(b: Bounds): boolean {
  return [b.x, b.y, b.width, b.height, b.x + b.width, b.y + b.height].every(Number.isFinite) && b.width > 0 && b.height > 0;
}
function extent(surfaces: readonly Surface[]): Bounds {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const surface of surfaces) for (const ring of surface.rings) for (const p of ring) {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
  }
  const b = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  requireValid(boundsValid(b), 'invalid geometry bounds');
  return Object.freeze(b);
}

// Even-odd fill matches the certified SVG, including holes. Boundary points are excluded.
export function containsPoint(surface: Surface, p: Point): boolean {
  if (!pointValid(p)) return false;
  let inside = false;
  for (const ring of surface.rings) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
      const dx = b.x - a.x, dy = b.y - a.y;
      const cross = (p.x - a.x) * dy - (p.y - a.y) * dx;
      if (Math.abs(cross) <= 1e-9 * Math.max(1, Math.hypot(dx, dy)) && p.x >= Math.min(a.x, b.x) - 1e-9 && p.x <= Math.max(a.x, b.x) + 1e-9 && p.y >= Math.min(a.y, b.y) - 1e-9 && p.y <= Math.max(a.y, b.y) + 1e-9) return false;
      if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (p.y - a.y) * dx / dy) inside = !inside;
    }
  }
  return inside;
}

export class WorldRepository {
  readonly #territories: Map<string, Territory>;
  readonly #surfaces: Map<string, Surface>;
  readonly #regions: Map<string, Region>;
  readonly #destinations: Map<string, Destination>;
  readonly #regionByTerritory = new Map<string, string>();
  readonly #destinationsByRegion = new Map<string, readonly Destination[]>();
  constructor(input: RepositoryInput) {
    this.#territories = index(input.territories.map(t => Object.freeze({ ...t, surfaceIds: Object.freeze([...t.surfaceIds]) })), t => t.id);
    this.#surfaces = index(input.surfaces.map(s => {
      requireValid(s.rings.length > 0 && s.rings.every(r => r.length >= 3 && r.every(pointValid)), `invalid rings ${s.id}`);
      const value = Object.freeze({ ...s, rings: Object.freeze(s.rings.map(r => Object.freeze(r.map(p => Object.freeze({ ...p }))))) });
      extent([value]);
      return value;
    }), s => s.id);
    requireValid(this.#territories.size === 55 && this.#surfaces.size === 222, 'expected 55 territories and 222 surfaces');
    const claimed = new Set<string>();
    for (const t of this.#territories.values()) {
      const validName = t.name === null ? /^IND-0[1-4]$/.test(t.id) : typeof t.name === 'string' && t.name.trim() !== '';
      requireValid(validName && (t.id === 'DC' ? t.surfaceIds.length === 0 : t.surfaceIds.length > 0), `invalid territory ${t.id}`);
      for (const id of t.surfaceIds) {
        requireValid(!claimed.has(id) && this.#surfaces.get(id)?.territoryId === t.id, `invalid surface assignment ${id}`);
        claimed.add(id);
      }
    }
    requireValid(this.#territories.has('DC') && claimed.size === this.#surfaces.size, 'incomplete territorial coverage');
    const regions = index(input.regions, r => r.regionId);
    requireValid(regions.size === 12, 'expected 12 regions');
    this.#regions = new Map();
    for (const r of regions.values()) {
      requireValid(/^R(?:0[1-9]|1[0-2])$/.test(r.regionId) && r.name.trim() !== '' && r.territoryIds.length > 0, `invalid region ${r.regionId}`);
      requireValid(r.viewBounds === null || boundsValid(r.viewBounds), `invalid view bounds ${r.regionId}`);
      const surfaceIds: string[] = [];
      for (const id of r.territoryIds) {
        const t = this.#territories.get(id);
        requireValid(t && id !== 'DC' && !this.#regionByTerritory.has(id), `invalid regional assignment ${id}`);
        this.#regionByTerritory.set(id, r.regionId); surfaceIds.push(...t.surfaceIds);
      }
      const value = Object.freeze({ ...r, territoryIds: Object.freeze([...r.territoryIds]), assetIds: Object.freeze([...r.assetIds]), surfaceIds: Object.freeze(surfaceIds), viewBounds: r.viewBounds === null ? null : Object.freeze({ ...r.viewBounds }), geometryBounds: extent(surfaceIds.map(id => this.#surfaces.get(id)!)) });
      this.#regions.set(r.regionId, value);
    }
    requireValid(this.#regionByTerritory.size === 54, 'incomplete regional coverage');
    const locations = new Set<string>();
    this.#destinations = index(input.destinations.map(d => {
      const surface = this.#surfaces.get(d.surfaceId), regionId = this.#regionByTerritory.get(d.territoryId);
      requireValid(d.americanName.trim() !== '' && d.bbName === '' && ['M', 'V', 'P', 'L'].includes(d.category), `invalid destination ${d.id}`);
      requireValid(surface && regionId && surface.territoryId === d.territoryId && containsPoint(surface, d), `invalid position or assignment ${d.id}`);
      const location = `${d.x},${d.y}`;
      requireValid(!locations.has(location), `duplicate destination position ${d.id}`); locations.add(location);
      return Object.freeze({ ...d, regionId });
    }), d => d.id);
    for (const id of this.#regions.keys()) this.#destinationsByRegion.set(id, Object.freeze([...this.#destinations.values()].filter(d => d.regionId === id)));
    Object.freeze(this);
  }
  getTerritory(id: string): Territory | undefined { return this.#territories.get(id); }
  getSurface(id: string): Surface | undefined { return this.#surfaces.get(id); }
  getRegion(id: string): Region | undefined { return this.#regions.get(id); }
  getDestination(id: string): Destination | undefined { return this.#destinations.get(id); }
  getRegionForTerritory(id: string): Region | undefined { const region = this.#regionByTerritory.get(id); return region === undefined ? undefined : this.#regions.get(region); }
  getRegions(): readonly Region[] { return Object.freeze([...this.#regions.values()]); }
  getDestinations(): readonly Destination[] { return Object.freeze([...this.#destinations.values()]); }
  getDestinationsForRegion(id: string): readonly Destination[] { return this.#destinationsByRegion.get(id) ?? Object.freeze([]); }
}
