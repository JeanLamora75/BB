import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,rm,readFile,writeFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {prepareNeutral} from '../../src/portraits/por05-images.mjs';
import {profiles,profileKey,hash} from '../../src/portraits/por05-contract.mjs';
const source=new URL('../../src/portraits/n01/',import.meta.url);
test('N01 deployed sixteen verified variants',async()=>{
 const manifest=JSON.parse(await readFile(new URL('manifest.json',source),'utf8'));
 assert.equal(manifest.entries.length,16);
 assert.equal((await readdir(source)).length,17);
 const neutral=await prepareNeutral();
 for(const p of profiles()){
  const entry=manifest.entries.find(e=>e.key===profileKey(p));
  assert.ok(entry);
  const bytes=await readFile(new URL(entry.file,source));
  assert.equal(hash(bytes),entry.sha256);
  assert.equal(bytes.length,entry.bytes);
  assert.deepEqual(neutral(p),bytes);
  const m=await sharp(bytes).metadata();
  assert.equal(m.format,p.format);assert.equal(m.width,p.size);assert.equal(m.height,p.size);assert.ok(m.hasAlpha);
  const copy=neutral(p);copy.fill(0);assert.deepEqual(neutral(p),bytes);
 }
});
test('N01 missing or corrupted file is unavailable without regeneration',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'bb-n01-'));
 const dir=pathToFileURL(folder+'/');
 try{
  await cp(fileURLToPath(source),folder,{recursive:true});
  const p=profiles()[0],manifest=JSON.parse(await readFile(new URL('manifest.json',dir),'utf8')),entry=manifest.entries.find(e=>e.key===profileKey(p));
  const file=new URL(entry.file,dir);
  await writeFile(file,Buffer.from('corrupt'));
  let neutral=await prepareNeutral(dir);assert.throws(()=>neutral(p),{code:'FALLBACK_UNAVAILABLE',status:503});
  await rm(file);
  neutral=await prepareNeutral(dir);assert.throws(()=>neutral(p),{code:'FALLBACK_UNAVAILABLE',status:503});
 }finally{await rm(folder,{recursive:true,force:true});}
});
