import type { WorldRepository } from './repository.js';

export type SimulationRepository = Pick<WorldRepository, 'getRegions' | 'getDestinations'>;
export type Access = 'accessible' | 'locked';
export type LockReason = 'region-locked' | 'destination-locked';
export type SimulatedTeam = Readonly<{ id: string; name: string; destinationId: string }>;
export type Scenario = Readonly<{ id: string; accessibleRegionIds: readonly string[]; lockedDestinationIds: readonly string[]; teams: readonly SimulatedTeam[] }>;
export type RegionState = Readonly<{ regionId: string; access: Access }>;
export type DestinationState = Readonly<{ destinationId: string; regionId: string; access: Access; lockReason: LockReason | null; teams: readonly SimulatedTeam[] }>;
export type ChallengeResult = Readonly<{ ok: true; challenge: Readonly<{ kind: 'simulated'; scenarioId: string; destinationId: string; opponentId: string }> }> | Readonly<{ ok: false; reason: LockReason | 'unknown-destination' | 'no-teams' | 'invalid-opponent' }>;
export type PilotScenarioId = 'S01' | 'S03' | 'S05' | 'S07' | 'S09';

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(`WorldSimulation: ${message}`);
}
function validId(id: string): boolean { return typeof id === 'string' && id.trim() !== ''; }
function selected(ids: readonly string[], known: ReadonlySet<string>, label: string): Set<string> {
  const result = new Set<string>();
  for (const id of ids) {
    check(known.has(id) && !result.has(id), `invalid or duplicate ${label} ${id}`);
    result.add(id);
  }
  return result;
}
const emptyTeams: readonly SimulatedTeam[] = Object.freeze([]);
const emptyDestinations: readonly DestinationState[] = Object.freeze([]);

// The scenario is an immutable experimental snapshot, not a progression engine.
export class WorldSimulation {
  readonly scenarioId: string;
  readonly #regions = new Map<string, RegionState>();
  readonly #destinations = new Map<string, DestinationState>();
  readonly #byRegion = new Map<string, readonly DestinationState[]>();
  constructor(repository: SimulationRepository, scenario: Scenario) {
    check(validId(scenario.id), 'invalid scenario ID');
    this.scenarioId = scenario.id;
    const regions = repository.getRegions(), destinations = repository.getDestinations();
    const regionIds = new Set(regions.map(r => r.regionId)), destinationIds = new Set(destinations.map(d => d.id));
    const accessible = selected(scenario.accessibleRegionIds, regionIds, 'region');
    const locked = selected(scenario.lockedDestinationIds, destinationIds, 'destination');
    const teamIds = new Set<string>(), teams = new Map<string, SimulatedTeam[]>();
    for (const team of scenario.teams) {
      check(validId(team.id) && !teamIds.has(team.id) && validId(team.name) && destinationIds.has(team.destinationId), `invalid team ${team.id}`);
      teamIds.add(team.id);
      const list = teams.get(team.destinationId) ?? [];
      list.push(Object.freeze({ id: team.id, name: team.name, destinationId: team.destinationId }));
      teams.set(team.destinationId, list);
    }
    for (const region of regions) this.#regions.set(region.regionId, Object.freeze({ regionId: region.regionId, access: accessible.has(region.regionId) ? 'accessible' : 'locked' }));
    const groups = new Map<string, DestinationState[]>();
    for (const d of destinations) {
      check(regionIds.has(d.regionId), `unknown region for ${d.id}`);
      const lockReason: LockReason | null = !accessible.has(d.regionId) ? 'region-locked' : locked.has(d.id) ? 'destination-locked' : null;
      const state: DestinationState = Object.freeze({ destinationId: d.id, regionId: d.regionId, access: lockReason === null ? 'accessible' : 'locked', lockReason, teams: lockReason === null ? Object.freeze(teams.get(d.id) ?? []) : emptyTeams });
      this.#destinations.set(d.id, state);
      const group = groups.get(d.regionId) ?? [];
      group.push(state); groups.set(d.regionId, group);
    }
    for (const [id, group] of groups) this.#byRegion.set(id, Object.freeze(group));
    Object.freeze(this);
  }
  getRegions(): readonly RegionState[] { return Object.freeze([...this.#regions.values()]); }
  getRegion(id: string): RegionState | undefined { return this.#regions.get(id); }
  getDestination(id: string): DestinationState | undefined { return this.#destinations.get(id); }
  getDestinationsForRegion(id: string): readonly DestinationState[] { return this.#byRegion.get(id) ?? emptyDestinations; }
  simulateChallenge(destinationId: string, opponentId: string): ChallengeResult {
    const d = this.getDestination(destinationId);
    if (!d) return Object.freeze({ ok: false, reason: 'unknown-destination' });
    if (d.lockReason !== null) return Object.freeze({ ok: false, reason: d.lockReason });
    if (d.teams.length === 0) return Object.freeze({ ok: false, reason: 'no-teams' });
    if (!d.teams.some(team => team.id === opponentId)) return Object.freeze({ ok: false, reason: 'invalid-opponent' });
    return Object.freeze({ ok: true, challenge: Object.freeze({ kind: 'simulated', scenarioId: this.scenarioId, destinationId, opponentId }) });
  }
}

// Deterministic lab fixtures only; region order and teams have no gameplay authority.
export function createPilotScenario(repository: SimulationRepository, id: PilotScenarioId): Scenario {
  check(['S01', 'S03', 'S05', 'S07', 'S09'].includes(id), `unknown pilot scenario ${id}`);
  const regions = repository.getRegions().map(r => r.regionId).sort();
  const accessibleRegionIds = regions.slice(0, id === 'S05' ? regions.length : id === 'S03' ? 6 : 1);
  const destinations = [...repository.getDestinations()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const target = destinations.find(d => accessibleRegionIds.includes(d.regionId));
  if (id === 'S07' || id === 'S09') check(target, `no accessible pilot destination for ${id}`);
  const lockedDestinationIds = id === 'S07' && target ? [target.id] : [];
  const teams = destinations.flatMap(d => id === 'S09' && d.id === target?.id ? [] : ['A', 'B'].map(suffix => Object.freeze({ id: `SIM-${d.id}-${suffix}`, name: `Équipe simulée ${suffix}`, destinationId: d.id })));
  return Object.freeze({ id, accessibleRegionIds: Object.freeze(accessibleRegionIds), lockedDestinationIds: Object.freeze(lockedDestinationIds), teams: Object.freeze(teams) });
}
