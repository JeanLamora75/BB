import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

test('Simulation Lab precache excludes World Lab pages, geometry and compiled modules', async () => {
  const root = await mkdtemp(join(tmpdir(), 'bb-cache-test-'));
  try {
    for (const dir of ['lab/world/assets/geometry', 'dist/world', 'dist/ai']) await mkdir(join(root, dir), { recursive: true });
    for (const path of ['lab/index.html', 'lab/sw.js', 'lab/world/index.html', 'lab/world/assets/geometry/pilot.mjs', 'dist/world/camera.js', 'dist/ai/match.js']) await writeFile(join(root, path), 'test');
    const script = fileURLToPath(new URL('../scripts/bb-lab-offline.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const manifest = JSON.parse((await readFile(join(root, 'lab/offline-assets.js'), 'utf8')).slice('self.BB_OFFLINE='.length).trimEnd().slice(0, -1));
    assert.deepEqual(manifest.paths, ['/', '/dist/ai/match.js', '/lab/index.html']);
  } finally { await rm(root, { recursive: true, force: true }); }
});
