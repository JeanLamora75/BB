import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApplicationServer } from '../server/application.mjs';
import { publicRoutes, gameRoutes, classifyRequestTarget } from '../server/routes.mjs';

let server;
function listen(app) {
  return new Promise((resolve, reject) => {
    app.once('error', reject);
    app.listen(0, '127.0.0.1', resolve);
  });
}
function close(app) { return new Promise((resolve, reject) => app.close(e => e ? reject(e) : resolve())); }
function get(path, method = 'GET', app = server, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: app.address().port, path, method, headers }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}
before(async () => { server = createApplicationServer(); await listen(server); });
after(async () => { if (server?.listening) await close(server); });

test('APP02 : toutes les URL publiques APP01 sont reconnues sans fonctionnalité fictive', async () => {
  for (const path of publicRoutes) {
    const r = await get(path);
    assert.equal(r.status, 200, path);
    assert.match(r.headers['content-type'], /^text\/html/);
    assert.doesNotMatch(r.body, /<form\b/i);
    assert.match(r.body, /Roughby/);
    if(path!=='/') assert.match(r.body, /pas encore disponible/);
  }
  assert.equal((await get('/static/app02.css')).status, 200);
});

test('APP02 : routes privées fermées même avec des cookies ou en-têtes forgés', async () => {
  for (const path of gameRoutes) {
    const r = await get(path + '?session=test', 'GET', server, { Cookie: 'session=fake', Authorization: 'Bearer fake' });
    assert.equal(r.status, 302, path);
    assert.equal(r.headers.location, '/login');
    assert.equal(r.headers['cache-control'], 'no-store');
  }
  for (const method of ['GET', 'POST', 'DELETE', 'HEAD']) {
    assert.equal((await get('/api/game/club', method)).status, 401);
  }
});

test('APP02 : health ne prétend pas vérifier PostgreSQL, et HEAD respecte HTTP', async () => {
  const r = await get('/api/health');
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(r.body), { status: 'ok', stage: 'APP02' });
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.match(r.headers['content-security-policy'], /frame-ancestors 'none'/);
  const h = await get('/api/health', 'HEAD');
  assert.equal(h.body, '');
  assert.equal(h.headers['content-length'], r.headers['content-length']);
  const denied = await get('/api/health', 'POST');
  assert.equal(denied.status, 405);
  assert.equal(denied.headers.allow, 'GET, HEAD');
});

test('APP02 : les fichiers privés, moteurs, alias et traversées sont refusés', async () => {
  for (const path of [
    '/.env', '/.git/config', '/package.json', '/pnpm-lock.yaml', '/README.md',
    '/lab/index.html', '/lab/world/index.html', '/admin/index.html', '/data/world/geography/pilot.mjs',
    '/assets/world/cartography/manifests/legacy.json', '/app/world/index.html',
    '/dist/world/index.js', '/src/world/index.ts', '/scripts/data-studio/init-db.mjs',
    '/app/public/index.html', '/static/other.css', '/static/../.env', '/static/%2e%2e/.env',
    '/static/%252e%252e/.env', '/static//app02.css', '/static/./app02.css',
    '/game/inconnue', '/api%2fhealth', '//api/health', 'http://example.test/api/health',
  ]) assert.equal((await get(path)).status, 404, path);
  assert.equal(classifyRequestTarget('/static\\app02.css'), null);
  assert.equal((await get('/static/app02.css?revision=1')).status, 200);
});

test('APP02 : une ressource autorisée ne peut pas être remplacée par un lien symbolique', async t => {
  if (process.platform === 'win32') return t.skip('Liens symboliques Windows : droits spécifiques');
  const root = await mkdtemp(join(tmpdir(), 'bb-app02-'));
  const app = createApplicationServer({ root });
  try {
    await mkdir(join(root, 'app/public'), { recursive: true });
    await writeFile(join(root, '.env'), 'SECRET_TEST');
    await symlink(join(root, '.env'), join(root, 'app/public/app02.css'));
    await listen(app);
    const r = await get('/static/app02.css', 'GET', app);
    assert.equal(r.status, 500);
    assert.doesNotMatch(r.body, /SECRET_TEST/);
  } finally {
    if (app.listening) await close(app);
    await rm(root, { recursive: true, force: true });
  }
});

test('APP06 : modules et icônes sont servis uniquement via les alias explicites', async () => {
  for (const name of ['team','staff','finances','facilities']) {
    const r=await get('/static/roughby-'+name+'.mjs');
    assert.equal(r.status,200); assert.match(r.headers['content-type'],/^text\/javascript/);
    assert.match(r.body,/export function mount/);
    assert.equal((await get('/app/'+name+'/'+name+'.mjs')).status,404);
  }
  for(const name of ['office','team','club','world','more']) {
    const r=await get('/static/roughby-icon-'+name+'.svg');
    assert.equal(r.status,200); assert.equal(r.headers['content-type'],'image/svg+xml');
    assert.match(r.body,/<svg\b/); assert.equal((await get('/assets/ui/icons/'+name+'.svg')).status,404);
  }
  const shell=await get('/static/roughby-shell.css');
  assert.match(shell.body,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(shell.body,/mask:var\(--nav-image\)/);
});
test('APP06 : illustrations facultatives, HEAD, et alias stricts',async()=>{
  const root=await mkdtemp(join(tmpdir(),'roughby-assets-'));
  const app=createApplicationServer({root});
  try {
    await listen(app);
    assert.equal((await get('/static/roughby-hero.webp','GET',app)).status,404);
    assert.equal((await get('/static/roughby-office.webp','HEAD',app)).status,404);
    await mkdir(join(root,'assets/ui/public'),{recursive:true});
    await writeFile(join(root,'assets/ui/public/hero-stadium.webp'),'fixture');
    const r=await get('/static/roughby-hero.webp','GET',app);
    assert.equal(r.status,200); assert.equal(r.headers['content-type'],'image/webp');
    const head=await get('/static/roughby-hero.webp','HEAD',app);
    assert.equal(head.status,200); assert.equal(head.body,'');
    assert.equal(head.headers['content-length'],r.headers['content-length']);
    assert.equal((await get('/assets/ui/public/hero-stadium.webp','GET',app)).status,404);
    if(process.platform!=='win32'){
      await mkdir(join(root,'assets/ui/office'),{recursive:true});
      await writeFile(join(root,'.env'),'SECRET_TEST');
      await symlink(join(root,'.env'),join(root,'assets/ui/office/manager-office.webp'));
      const denied=await get('/static/roughby-office.webp','GET',app);
      assert.equal(denied.status,500); assert.doesNotMatch(denied.body,/SECRET_TEST/);
    }
  } finally { if(app.listening) await close(app); await rm(root,{recursive:true,force:true}); }
});
