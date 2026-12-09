import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateBootstrap,rasterMatrix,chooseProfile,selectVariant,CompressedCache,verifiedBlob,presentationBounds} from '../lab/world/asset-loader.mjs';
const boot=JSON.parse(await readFile(new URL('../lab/world/assets/manifest.json',import.meta.url)));
test('approved package resolves and freezes every resource',()=>{const b=validateBootstrap(structuredClone(boot));assert.equal(Object.keys(b.assets).length,92);assert.ok(Object.isFrozen(b.profiles.standard.maps));const x=structuredClone(boot);delete x.assets[Object.keys(x.assets)[0]];assert.throws(()=>validateBootstrap(x))});
test('matrix composes T A inverse without stretching',()=>{assert.deepEqual(rasterMatrix({getMatrix:()=>({a:2,d:2,e:100,f:50})},{transform:[4,0,0,4,20,-40]}),[.5,0,0,.5,90,70])});
test('auto never HD, manual frame memory guard',()=>{assert.equal(chooseProfile('auto',{width:360,height:640},1),'eco');assert.equal(chooseProfile('auto',{width:1280,height:720},3),'standard');assert.equal(chooseProfile('auto',{width:1280,height:720},2,{saveData:true}),'eco');const c=selectVariant(boot,'R00','hd',true,{width:360,height:640},3);assert.equal(c.frame,null);assert.equal(c.profile,'hd')});
test('LRU uses compressed byte budget',()=>{const c=new CompressedCache(5);c.put('a',new Blob(['abc']));c.put('b',new Blob(['de']));c.get('a');c.put('c',new Blob(['f']));assert.equal(c.get('b'),undefined);assert.equal(c.bytes,4)});
test('verify actual asset and reject corruption',async()=>{const a=boot.assets[boot.profiles.eco.maps.R00.fund],buf=await readFile(new URL('../lab/world/assets/'+a.path,import.meta.url));const f=async()=>new Response(buf);assert.equal((await verifiedBlob(new URL('http://localhost/'),a,undefined,f)).size,a.bytes);await assert.rejects(verifiedBlob(new URL('http://localhost/'),{...a,sha256:'0'.repeat(64)},undefined,f),/empreinte/)});

test('all 39 frame extents include logical map and actual raster edges',()=>{
  for(const p of Object.values(boot.profiles))for(const m of Object.values(p.maps)){
    const a=boot.assets[m.frame],b=presentationBounds(a),[s,,,t,e,f]=a.transform,[x,y,w,h]=a.viewBounds;
    assert.ok(b.x<=x&&b.y<=y&&b.x+b.width>=x+w-1e-8&&b.y+b.height>=y+h-1e-8);
    assert.ok(b.x<=-e/s+1e-8&&b.y<=-f/t+1e-8&&b.x+b.width>=(a.width-e)/s-1e-8&&b.y+b.height>=(a.height-f)/t-1e-8);
  }
});

test('compressed LRU protects active resources and reduces cap without evicting them',()=>{
  const c=new CompressedCache(8);c.protect(['active']);c.put('active',new Blob(['aaaa']));c.put('old',new Blob(['bbb']));c.put('new',new Blob(['cc']));
  assert.ok(c.get('active'));assert.equal(c.get('old'),undefined);assert.equal(c.bytes,6);
  c.setCap(4);assert.equal(c.bytes,4);assert.ok(c.get('active'));c.protect([]);c.setCap(2);assert.equal(c.bytes,0);
});
