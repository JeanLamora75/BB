// Laboratory-only adapter: these fixtures do not represent the state of a BB club.
import { createPilotScenario } from '../../dist/world/simulation.js';
export const demoScenario = (repository, id) => createPilotScenario(repository, id);
