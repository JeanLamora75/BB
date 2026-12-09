import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const base = '_bmad-output/planning-artifacts/architecture/spike-world/';
const sources = Object.freeze({
  master: ['checkpoint-w05/W05-maitre.svg', 'bfbb99474943bd144cf90d0a69814dfd9a62683f'],
  catalogue: ['checkpoint-w05/catalogue-55-entites.json', '302f5573a95c01e447c11de967f91fbf8f31c35c'],
  surfaces: ['checkpoint-w05/surfaces-222.csv', '9e154bd073fb2d8aa5d178611ff360ddeb6045d2'],
  destinations: ['checkpoint-wl02/WL02-destinations-50.csv', '8addd47bd141ab9e81735614e9026ca3dc0da8db'],
  regional: ['checkpoint-wl03/WL03-1b-regions.svg', '41a7ab80cd53ae33e05e8fcb6f3902d2f3498c7c'],
});
const regionNames = ['Pacifique', 'Rocheuses', 'Sud-Ouest', 'Grandes Plaines', 'Golfe du Mexique', 'Grands Lacs', 'Centre-Est', 'Sud-Est', 'Atlantique central', 'Nord-Est', 'Alaska', 'Hawaï'];
const regionTerritories = ['WA OR CA NV', 'ID MT WY UT CO', 'AZ NM IND-02', 'ND SD NE KS OK', 'TX LA MS AL', 'MN WI MI IL IN OH IND-01', 'IA MO AR KY TN', 'GA FL SC NC IND-04', 'VA WV MD DE NJ PA IND-03', 'NY VT NH ME MA CT RI', 'AK', 'HI'];
const regionCounts = [30, 7, 6, 12, 27, 12, 10, 31, 16, 26, 35, 10];
function check(ok, message) { if (!ok) throw new Error(`World pilot: ${message}`); }
function attribute(tag, name) {
  const value = tag.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1];
  check(value !== undefined, `missing ${name}`); return value;
}
function rings(d) {
  const result = [];
  let current = null;
  const tokens = d.trim().split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === 'M' || token === 'L') {
      const pair = tokens[++i];
      check(/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(pair ?? ''), 'invalid polygon coordinate');
      const [x, y] = pair.split(',').map(Number);
      if (token === 'M') { check(current === null, 'unclosed ring'); current = []; }
      check(current !== null, 'missing ring start'); current.push({ x, y });
    } else if (token === 'Z') {
      check(current !== null && current.length >= 3, 'invalid ring'); result.push(current); current = null;
    } else { throw new Error(`World pilot: unsupported path token ${token}`); }
  }
  check(current === null && result.length > 0, 'unclosed or empty path'); return result;
}
function paths(svg) {
  return [...svg.matchAll(/<path\b[^>]*\bid="surface-[^"]+"[^>]*>/g)].map(([tag]) => ({ id: attribute(tag, 'id').slice(8), territoryId: attribute(tag, 'data-territory'), rings: rings(attribute(tag, 'd')) }));
}
function csv(text, separator, header) {
  const [first, ...lines] = text.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  check(first === header, 'unexpected CSV header');
  const columns = header.split(separator);
  return lines.map(line => {
    const values = line.split(separator);
    check(values.length === columns.length && !line.includes('"'), 'unsupported pilot CSV row');
    return Object.fromEntries(columns.map((key, i) => [key, values[i]]));
  });
}

// This importer targets the pinned pilot formats, not arbitrary SVG or CSV files.
export function parsePilotSources(input) {
  const catalogue = JSON.parse(input.catalogue);
  const surfaces = paths(input.master);
  const byId = new Map(surfaces.map(s => [s.id, s]));
  check(surfaces.length === 222 && byId.size === 222, 'invalid master surface count');
  check(surfaces.flatMap(s => s.rings).flat().length === 8305, 'invalid master vertex count');
  const surfaceRows = csv(input.surfaces, ';', 'surface;territoire;aire_raster_W04_4_px2;aire_vectorielle_px2;statut_attribution;statut_historique;svg_id;trous;ancre_x;ancre_y');
  for (const rows of [surfaceRows, catalogue.surfaces]) {
    check(rows.length === 222 && new Set(rows.map(r => r.surface)).size === 222, 'invalid surface catalogue');
    for (const r of rows) {
      const s = byId.get(r.surface);
      check(s && s.territoryId === r.territoire && r.svg_id === `surface-${s.id}` && Number(r.trous) === s.rings.length - 1, `surface mismatch ${r.surface}`);
    }
  }
  const territories = catalogue.entites.map(t => ({ id: t.id, name: t.nom, surfaceIds: t.surfaces }));
  const regionalGroups = [...input.regional.matchAll(/<g id="region-(R\d{2})"[^>]*>([\s\S]*?)(?=<g id="region-|<\/svg>)/g)];
  check(regionalGroups.length === 12, 'invalid regional group count');
  const claimed = new Set();
  const regions = regionalGroups.map(([, regionId, svg], i) => {
    check(regionId === `R${String(i + 1).padStart(2, '0')}`, 'unexpected regional ID');
    const regionalPaths = paths(svg), territoryIds = regionTerritories[i].split(' ');
    check(regionalPaths.length === regionCounts[i], `invalid surface count ${regionId}`);
    for (const s of regionalPaths) {
      const master = byId.get(s.id);
      check(master && !claimed.has(s.id) && territoryIds.includes(s.territoryId) && master.territoryId === s.territoryId && JSON.stringify(master.rings) === JSON.stringify(s.rings), `regional mismatch ${s.id}`);
      claimed.add(s.id);
    }
    return { regionId, name: regionNames[i], territoryIds, viewBounds: null, assetIds: [] };
  });
  check(claimed.size === 222, 'incomplete regional surface coverage');
  const destinations = csv(input.destinations, ',', 'id,nom_americain,nom_bb,categorie,territoire,surface,x,y').map(r => {
    check(r.x.trim() !== '' && r.y.trim() !== '', `missing coordinate ${r.id}`);
    return { id: r.id, americanName: r.nom_americain, bbName: r.nom_bb, category: r.categorie, territoryId: r.territoire, surfaceId: r.surface, x: Number(r.x), y: Number(r.y) };
  });
  check(destinations.length === 50, 'invalid pilot destination count');
  return { territories, surfaces, regions, destinations };
}

export function readPilotSources(root = new URL('../../../', import.meta.url)) {
  const input = {};
  for (const [key, [path, expected]] of Object.entries(sources)) {
    const bytes = readFileSync(new URL(base + path, root));
    const sha = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    check(sha === expected, `source blob mismatch ${path}`);
    input[key] = bytes.toString('utf8');
  }
  return parsePilotSources(input);
}
