import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8');
test('real World Lab loads skins and preserves native navigation controls', async () => {
  const [html, app, css] = await Promise.all(['lab/world/index.html','lab/world/app.mjs','lab/world/wm-da04-runtime.css'].map(read));
  assert.match(html, /href="\.\/wm-da04-runtime\.css"/);
  for (const id of ['back','retry-art','reset']) assert.ok(html.includes('class="wm-action wm-action-secondary" id="'+id+'"'));
  for (const direction of ['out','in','left','right','up','down']) assert.ok(html.includes('class="wm-compact" data-camera="'+direction+'"'));
  assert.match(app, /b\.dataset\.focusKey = key/);
  assert.match(app, /r\.access === 'accessible'\);/);
  assert.match(app, /d\.access !== 'locked'\);/);
  assert.match(app, /team\.id\}`, true\);/);
  assert.match(app, /navigation\.selectOpponent\(key\.slice\(5\)\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /:disabled/);
  const pngs = [...css.matchAll(/url\("\.\.\/\.\.\/(assets\/world\/ornaments\/[^"]+\.png)"\)/g)].map(m=>m[1]);
  assert.equal(new Set(pngs).size,12);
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
  const css=await read('lab/world/wm-da04-runtime.css');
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
  const denied=await fetch(address+'/assets/world/ornaments/PAN01-panneau-destination.png');
  assert.equal(denied.status,404);
});
