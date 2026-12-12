import { readFile, writeFile, rename } from 'node:fs/promises';
import { pilot } from '../../../../lab/world/assets/geometry/pilot.mjs';
import { generateR01, hasProtectedCorrections } from './generate-r01.mjs';

const file = new URL('../../../../lab/world/assets/roads/R01.mjs', import.meta.url);
const mode = process.argv[2];
if (!['--check', '--write'].includes(mode) || process.argv.length !== 3) {
  throw Error('Usage : node scripts/world/runtime/roads/cli-r01.mjs --check|--write');
}
const prefix = '// Référentiel généré explicitement ; ne pas régénérer au chargement.\nexport const roadsR01 = ';
const output = prefix + JSON.stringify(generateR01(pilot), null, 2) + ';\n';
let current;
try { current = await readFile(file, 'utf8'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
if (mode === '--check') {
  if (current !== output) throw Error('Le référentiel diverge du résultat généré.');
  console.log('R01 reproductible : référentiel identique.');
} else if (current === output) {
  console.log('R01 inchangé.');
} else {
  if (current !== undefined) {
    if (!current.startsWith(prefix) || !current.endsWith(';\n')) throw Error('Format du référentiel non reconnu ; écriture refusée.');
    const saved = JSON.parse(current.slice(prefix.length, -2));
    if (hasProtectedCorrections(saved)) {
      throw Error('Corrections protégées présentes ; régénération refusée.');
    }
  }
  const temporary = new URL('./R01.mjs.tmp', file);
  await writeFile(temporary, output, { flag: 'wx' });
  await rename(temporary, file);
  console.log('Référentiel R01 enregistré.');
}
