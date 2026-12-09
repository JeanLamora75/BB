import { mkdir, writeFile } from 'node:fs/promises';
import { readPilotSources } from './read-pilot.mjs';
import { WorldRepository } from '../../../dist/world/repository.js';

const pilot = readPilotSources();
new WorldRepository(pilot);
const directory = new URL('../../../lab/world/assets/geometry/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL('pilot.mjs', directory), `export const pilotSchema = 1;\nexport const pilot = ${JSON.stringify(pilot)};\n`, 'utf8');
console.log('World Lab : corpus géographique de diagnostic vérifié et généré.');
