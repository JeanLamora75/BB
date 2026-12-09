import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8');
test('real World Lab loads skins and preserves native navigation controls', async () => {
  const [html, app, css, panels] = await Promise.all(['lab/world/index.html','lab/world/app.mjs','lab/world/wm-da04-runtime.css','lab/world/wm-da04-panels.css'].map(read));
  assert.ok(html.includes('href="./wm-da04-panels.css"'));
  assert.ok(html.includes('href="./wm-da04-theme.css"'));
  assert.ok(html.includes('<body class="wm-medieval" data-view="world" data-mode="player">'));
  assert.ok(html.includes('id="panel" class="wm-panel"'));
  assert.ok(html.includes('id="panel-kind" class="wm-plaque"'));
  assert.ok(html.includes('id="panel-title" class="wm-title" tabindex="-1"'));
  assert.ok(html.includes('id="zoom" class="wm-plaque"'));
  assert.ok(app.includes("challenge: 'Défi simulé'"));
  assert.ok(app.includes("context('Défi accepté'"));
  assert.ok(app.includes("context('Équipes'"));
  assert.ok(app.includes("context('Destinations'"));
  assert.equal((panels.match(/border-image: url/g)||[]).length,4);
  assert.ok(panels.includes('forced-colors: active'));
  assert.match(html, /href="\.\/wm-da04-runtime\.css"/);
  for (const id of ['back','retry-art','reset']) assert.match(html, new RegExp('class="wm-action wm-action-secondary(?: wm-technical)?" id="'+id+'"'));
  for (const direction of ['out','in','left','right','up','down']) assert.ok(html.includes('class="wm-compact" data-camera="'+direction+'"'));
  assert.match(app, /b\.dataset\.focusKey = key/);
  assert.match(app, /worldRegionRow\(region\.name, r\.regionId, r\.access === 'accessible'\);/);
  assert.match(app, /d\.access !== 'locked'\);/);
  assert.match(app, /team\.id\}`, true\);/);
  assert.match(app, /navigation\.selectOpponent\(key\.slice\(5\)\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /:disabled/);
  const pngs = [...(css + '\n' + panels).matchAll(/url\("\.\.\/\.\.\/(assets\/world\/ornaments\/[^"]+\.png)"\)/g)].map(m=>m[1]);
  assert.equal(new Set(pngs).size,16);
  for(const id of ['PAN01','PAN02','PAN03','PAN04']) assert.ok(pngs.some(p=>p.includes('/'+id+'-')));
  for (const p of pngs) {
    const bytes=await readFile(new URL(p,root));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  }
});
test('portable HTTP server serves only the required ornament PNGs with correct MIME', {timeout:15000}, async t=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL('scripts/world/runtime/serve-pc.mjs',root)),'0'],{stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  const address=await new Promise((resolve,reject)=>{
    let output='';
    const timer=setTimeout(()=>reject(new Error('Server did not start')),5000);
    child.once('error', e=>{clearTimeout(timer);reject(e)});
    child.once('exit', code=>{clearTimeout(timer);reject(new Error('Server exited: '+code))});
    child.stdout.on('data', chunk=>{output+=chunk;const m=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);resolve(m[0])}});
  });
  const css=(await read('lab/world/wm-da04-runtime.css'))+'\n'+(await read('lab/world/wm-da04-panels.css'));
  const pngs=[...css.matchAll(/url\("\.\.\/\.\.\/(assets\/world\/ornaments\/[^"]+\.png)"\)/g)].map(m=>m[1]);
  for(const p of pngs){
    const res=await fetch(address+'/'+p);
    assert.equal(res.status,200,p);
    assert.equal(res.headers.get('content-type'),'image/png');
    const actual=Buffer.from(await res.arrayBuffer());
    const expected=await readFile(new URL(p,root));
    const hash=b=>createHash('sha256').update(b).digest('hex');
    assert.equal(hash(actual),hash(expected),p);
  }
  for (const path of ['assets/world/ornaments/B05-O01.png','assets/world/textures/MAT06-tissu-eprouve.png','assets/world/ornaments/PAN05-inconnu.png']) {
    const denied=await fetch(address+'/'+path);
    assert.equal(denied.status,404,path);
  }
});

test('medieval shell reuses PAN01 without modifying map internals', async () => {
  const theme = await read('lab/world/wm-da04-theme.css');
  assert.match(theme, /--wm-heading-font: Georgia/);
  assert.match(theme, /--wm-body-font: system-ui/);
  assert.match(theme, /--wm-focus-color: #ffd782/);
  assert.doesNotMatch(theme, /--wm-focus:/);
  assert.match(theme, /PAN01-panneau-destination\.png"\) 108 48 52 48 stretch/);
  assert.match(theme, /forced-colors: active/);
  assert.match(theme, /max-width: 700px/);
  assert.doesNotMatch(theme, /#(?:map|geometry|artwork|markers)\b|\.marker\b/);
  assert.doesNotMatch(theme, /@import|https?:\/\//);
  const assets = [...theme.matchAll(/url\("([^"]+)"\)/g)].map(m=>m[1]);
  assert.deepEqual(assets, ['../../assets/world/ornaments/PAN01-panneau-destination.png']);
  const colors = Object.fromEntries([...theme.matchAll(/--wm-([a-z-]+): (#[0-9a-f]{6});/g)].map(m=>[m[1],m[2]]));
  const luminance = h => {
    const rgb = h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  };
  for (const [fg,bg] of [['ivory','shell'],['ivory','surface'],['ivory','wood'],['muted','surface'],['paper-ink','paper']]) {
    const a=luminance(colors[fg]), b=luminance(colors[bg]);
    assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5, fg+'/'+bg);
  }
});
