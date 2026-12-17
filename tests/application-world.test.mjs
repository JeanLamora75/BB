import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createApplicationServer} from '../server/application.mjs';
import {classifyRequestTarget} from '../server/routes.mjs';
import {token,digest} from '../server/auth/security.mjs';

const runtime=[...['camera','density','navigation','repository','simulation'].map(x=>x+'.js'),
  ...['asset-loader','interaction','labels','renderer','road-layer','v3-artwork','v3-tile-loader','wm-da05-assets'].map(x=>'presentation/'+x+'.mjs')];
test('APP07 : accès World authentifié, club initialisé, document isolé et refus Lab',async t=>{
  const root=await mkdtemp(join(tmpdir(),'roughby-world-'));
  const session=token();let initialized=false,revoked=false;
  const store={session:async hash=>hash===digest(session)&&!revoked?{account_id:'test',email:'test@example.test',club_id:'test',initialized_at:initialized?new Date():null}:null};
  const server=createApplicationServer({root,auth:{store}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await rm(root,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port;
  const get=(path,auth=true,method='GET')=>fetch(base+path,{method,redirect:'manual',headers:auth?{Cookie:'bb_session='+session}:{}});
  const put=async(path,data)=>{const file=join(root,path);await mkdir(dirname(file),{recursive:true});await writeFile(file,data);};
  assert.equal((await get('/game/world',false)).status,302);
  assert.equal((await get('/app/world/index.html',false)).status,404);
  assert.equal((await get('/app/world/index.html')).status,403);
  assert.equal((await get('/game/world')).headers.get('location'),'/game/onboarding');
  initialized=true;
  const shell=await get('/game/world');
  assert.equal(shell.status,200);assert.match(shell.headers.get('content-security-policy'),/frame-src 'self'/);
  assert.match(await shell.text(),/class="game-nav dark"/);
  assert.equal((await get('/app/world/index.html')).status,503);
  await put('app/world/index.html',await readFile(new URL('../app/world/index.html',import.meta.url)));
  for(const name of runtime)await put('dist/world/'+name,'export {};');
  const doc=await get('/app/world/index.html');
  assert.equal(doc.status,200);
  assert.match(doc.headers.get('content-security-policy'),/frame-ancestors 'self'/);
  assert.match(doc.headers.get('content-security-policy'),/img-src 'self' blob:/);
  const html=await doc.text();
  assert.match(html,/Roughby — Atlas du Monde/);
  assert.match(html,/shell-embed\.css/);
  assert.match(html,/id="show-roads" type="checkbox" checked/);
  assert.match(html,/value="v3" selected/);
  assert.equal((await get('/app/world/index.html?lab=1')).status,404);
  assert.equal((await get('/app/world/index.html?%6cab=1')).status,404);
  assert.equal((await get('/dist/world/camera.js',false)).status,404);
  assert.equal((await get('/dist/world/camera.js')).status,200);
  const head=await get('/dist/world/camera.js',true,'HEAD');
  assert.equal(head.status,200);assert.equal(await head.text(),'');
  assert.equal((await get('/dist/world/camera.js',true,'POST')).status,405);
  for(const path of ['/lab/world/demo.mjs','/lab/world/index.html','/data/world/networks/candidates/T2/T2-vue-active.json',
    '/assets/world/cartography/manifests/legacy.json','/dist/world/index.js','/dist/world/camera.d.ts','/src/world/camera.ts','/data/world/networks/legacy/R99.mjs','/static/../.env','/app/world/assets/v3/tiles/terrain/Z3/0-0.png','/app/world/assets/v3/tiles/terrain/Z0/999-999.png']){
    assert.equal((await get(path)).status,404,path);
  }
  const manifest=await readFile(new URL('../assets/world/cartography/manifests/legacy.json',import.meta.url));
  await put('assets/world/cartography/manifests/legacy.json',manifest);
  assert.equal((await get('/app/world/assets/manifest.json')).status,200);
  const sample=Object.values(JSON.parse(manifest).assets).find(a=>a.kind==='marker');
  await put('assets/world/cartography/runtime/shared/'+sample.path,'corrupted');
  assert.equal((await get('/app/world/assets/'+sample.path)).status,404);
  await put('assets/world/cartography/runtime/legacy/maps/world-lab-run-v1/rogue.webp','private');
  assert.equal((await get('/app/world/assets/maps/world-lab-run-v1/rogue.webp')).status,404);
  await put('assets/world/cartography/runtime/v3/qualified-c05/v3-experimental.json','{}');
  assert.equal((await get('/app/world/assets/v3/v3-experimental.json')).status,404);
  assert.equal((await get('/app/world/assets/v3/tiles/terrain/Z0/0-0.png')).status,404);
  if(process.platform!=='win32'){
    await put('.env','SECRET');
    await mkdir(join(root,'assets/world/ornaments'),{recursive:true});
    await symlink(join(root,'.env'),join(root,'assets/world/ornaments/ICO01-aide.png'));
    const response=await get('/assets/world/ornaments/ICO01-aide.png');
    assert.equal(response.status,404);assert.doesNotMatch(await response.text(),/SECRET/);
  }
  revoked=true;
  assert.equal((await get('/dist/world/camera.js')).status,404);
});
test('APP07 : les dépendances routières réelles sont autorisées, les chemins ambigus refusés',async()=>{
  const text=await readFile(new URL('../src/world/presentation/road-layer.mjs',import.meta.url),'utf8');
  const paths=[...text.matchAll(/from '\.\.\/\.\.\/\.\.\/(data\/world\/networks\/legacy\/[^']+)'/g)];
  assert.equal(paths.length,60);
  for(const [,path] of paths)assert.equal(classifyRequestTarget('/'+path)?.kind,'private-world',path);
  for(const path of ['/app/world//app.mjs','/app/world/%2e%2e/app.mjs','/app/world/../app.mjs','/dist/world/unknown.js'])assert.equal(classifyRequestTarget(path),null);
});
test('APP07 : montage World annulable et démontage idempotent',async()=>{
  const {mount,unmount}=await import('../app/world/shell-module.mjs');
  const signal=new AbortController();let removed=0, events=0;
  const frame={setAttribute(){},remove(){removed++},contentWindow:{Event,dispatchEvent(e){if(e.type==='pagehide')events++}}};
  globalThis.document={createElement:()=>frame};
  const root={classList:{add(){},remove(){}},replaceChildren(node){assert.equal(node,frame)}};
  try{
    mount({root,signal:signal.signal});
    assert.equal(frame.src,'/app/world/index.html');assert.equal(frame.title,'Atlas du Monde — Roughby');
    signal.abort();unmount();assert.equal(removed,1);assert.equal(events,1);
    mount({root,signal:signal.signal});assert.equal(removed,1);
  }finally{unmount();delete globalThis.document;}
});
