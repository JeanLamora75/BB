import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { atlasGroups,worldLabel } from '../lab/world/wm-da05-assets.mjs';
const root=new URL('../',import.meta.url);
test('atlas label names, collision and narrow fallback',()=>{
  const r={regionId:'R01',name:'Pacifique'},p={x:200,y:100},occupied=[];
  assert.equal(worldLabel(r,p,{width:800,height:400},occupied).text,'Pacifique');
  assert.equal(worldLabel(r,p,{width:800,height:400},occupied),null);
  assert.equal(worldLabel(r,p,{width:400,height:400},[]).text,'R01');
  assert.equal(worldLabel(r,{x:0,y:0},{width:800,height:400},[]),null);
});
test('all runtime atlas PNGs are delivered and served, source files remain private',{timeout:20000},async t=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL('scripts/world/runtime/serve-pc.mjs',root)),'0'],{stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  const address=await new Promise((resolve,reject)=>{
    let output='';const timer=setTimeout(()=>reject(Error('server timeout')),5000);
    child.once('error',e=>{clearTimeout(timer);reject(e)});
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exit '+code))});
    child.stdout.on('data',chunk=>{output+=chunk;const m=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);resolve(m[0])}});
  });
  const names=['HDR01-RB-atlas-du-monde.png',...Object.values(atlasGroups).flat()];
  assert.equal(new Set(names).size,20);
  for(const name of names){
    const path='assets/world/ornaments/'+name;
    const expected=await readFile(new URL(path,root));
    assert.equal(expected.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    const res=await fetch(address+'/'+path);
    assert.equal(res.status,200,path);assert.equal(res.headers.get('content-type'),'image/png');
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected,path);
  }
  for(const name of ['FRM01-cadre-carte-source.png','ICO01-aide.svg','ICO02-mixte.png']){
    const res=await fetch(address+'/assets/world/ornaments/'+name);assert.equal(res.status,404,name);
  }
});
