import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root=new URL('../',import.meta.url);
const read=p=>readFile(new URL(p,root),'utf8');
test('World V3.1 uses measured available height and preserves the map target',async()=>{
  const [html,css,app]=await Promise.all(['lab/world/index.html','lab/world/wm-da05-finish.css','lab/world/app.mjs'].map(read));
  assert.ok(html.includes('href="./wm-da05-finish.css"'));
  assert.ok(html.includes('class="wm-map-tools"'));
  assert.match(css,/height:100dvh/);
  assert.match(css,/container-type:size/);
  assert.match(css,/100cqh/);
  assert.match(css,/aspect-ratio:4\/3/);
  assert.match(css,/216 \/ var\(--wm-frame-paint\) stretch/);
  assert.match(css,/--wm-frame-space:27px/);
  assert.match(css,/--wm-frame-paint:54px/);
  assert.match(css,/background-size:384px 384px/);
  assert.match(css,/forced-colors:active/);
  assert.match(app,/new ResizeObserver/);
  assert.match(app,/event\.target\.closest\('\[data-camera\]'\)/);
  assert.doesNotMatch(css,/border-image:[^;]*\bfill\b/);
});
test('portable server exposes the two approved material PNGs but not their sources',{timeout:15000},async t=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL('scripts/world/runtime/serve-pc.mjs',root)),'0'],{stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  const address=await new Promise((resolve,reject)=>{
    let output=''; const timer=setTimeout(()=>reject(Error('server timeout')),5000);
    child.once('error',e=>{clearTimeout(timer);reject(e)});
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exit '+code))});
    child.stdout.on('data',chunk=>{output+=chunk;const m=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);resolve(m[0])}});
  });
  for(const name of ['parchemin-eprouve.png','MAT06-tissu-eprouve.png']){
    const path='assets/world/textures/'+name;
    const expected=await readFile(new URL(path,root));
    const res=await fetch(address+'/'+path);
    assert.equal(res.status,200,path);
    assert.equal(res.headers.get('content-type'),'image/png');
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected,path);
  }
  for(const name of ['MAT06-tissu-eprouve.svg','parchemin-eprouve.svg']){
    assert.equal((await fetch(address+'/assets/world/textures/'+name)).status,404,name);
  }
});

test('World V3.2 adds only scoped visual polish and retains accessibility fallback',async()=>{
  const [html,css]=await Promise.all(['lab/world/index.html','lab/world/wm-da05-polish.css'].map(read));
  assert.ok(html.includes('href="./wm-da05-polish.css"'));
  assert.ok(html.indexOf('wm-da05-polish.css')>html.indexOf('wm-da05-finish.css'));
  assert.match(css,/rgba\(239,219,182,\.50\)/);
  assert.match(css,/rgba\(33,26,21,\.94\)/);
  assert.match(css,/MAT06-tissu-eprouve\.png/);
  assert.match(css,/width:clamp\(210px,25vw,294px\)/);
  assert.match(css,/header::after\s*\{\s*content:none; display:none/);
  assert.match(css,/height:8px/);
  assert.match(css,/#panel\.wm-panel::after/);
  assert.match(css,/forced-colors:active/);
  assert.doesNotMatch(css,/#(?:map|geometry|artwork|markers|controls)\b|\.marker\b/);
  assert.doesNotMatch(css,/@import|https?:\/\//);
});
