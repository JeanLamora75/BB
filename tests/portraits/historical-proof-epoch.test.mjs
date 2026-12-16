import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {effectiveResourceEpoch} from '../../src/portraits/por05-runtime.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const manifest='cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6';
const catalogue='dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab';
const proof='scripts/portraits/v2/tests/test_lab_equipment.py';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const player=(resourceManifestSha256=manifest)=>({portrait_config:{provenance:{catalogueSha256:catalogue,resourceManifestSha256}}});

test('legacy epoch accepts current equipment tests without changing homologation',async()=>{
 const epoch=await effectiveResourceEpoch(player(),{repo:root,runtimeIdentity:'proof-regression'});
 assert.match(epoch,/^[a-f0-9]{64}$/);
});

test('a different manifest cannot bypass a resource mismatch by naming the historical test',async()=>{
 const repo=await mkdtemp(join(tmpdir(),'bb-proof-'));
 try{
  const path=join(repo,proof);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,'original');
  const folder=join(repo,'docs/architecture/por01/bundle');
  await mkdir(folder,{recursive:true});
  const body=JSON.stringify({resources:{[proof]:sha('original')}});
  const id=sha(body);
  await writeFile(join(folder,'catalogue-'+catalogue+'.json'),'{}');
  await writeFile(join(folder,'manifest-'+id+'.json'),body);
  assert.match(await effectiveResourceEpoch(player(id),{repo,runtimeIdentity:'proof-regression'}),/^[a-f0-9]{64}$/);
  await writeFile(path,'changed');
  assert.equal(await effectiveResourceEpoch(player(id),{repo,runtimeIdentity:'proof-regression'}),null);
 }finally{await rm(repo,{recursive:true,force:true});}
});
