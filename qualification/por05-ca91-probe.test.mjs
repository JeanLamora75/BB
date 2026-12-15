import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {localAssociationSecret,runtimeAttestation} from '../src/portraits/por05-runtime.mjs';
test('CA91 real Python startup probe failure reuses only authenticated unchanged runtime attestation',async()=>{
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-ca91-probe-')));
 const cacheRoot=join(root,'cache'),repo=join(root,'repo'),bad=join(root,'bad-home');
 const python=process.env.BB_TEST_PYTHON||'python';
 const old=process.env.PYTHONHOME;
 try{
  await mkdir(repo);await mkdir(bad);
  const secret=await localAssociationSecret(cacheRoot,{repo});
  const args={cacheRoot,repo,secret,python};
  const identity=await runtimeAttestation(args);assert.match(identity,/^[a-f0-9]{64}$/);
  const path=join(cacheRoot,'.bb-por05-runtime-v1.json');
  const persisted=await readFile(path);
  // Real interpreter startup failure, without changing its executable or libraries.
  process.env.PYTHONHOME=bad;
  const failed=spawnSync(python,['-c','import sys; print(sys.version)'],{encoding:'utf8',timeout:10000});
  assert.equal(failed.error,undefined);assert.notEqual(failed.status,0);assert.ok(failed.stderr);
  assert.equal(await runtimeAttestation(args),identity);
  assert.deepEqual(await readFile(path),persisted);
  const envelope=JSON.parse(persisted);envelope.mac='0'.repeat(64);
  await writeFile(path,JSON.stringify(envelope));
  assert.equal(await runtimeAttestation(args),null);
  await rm(path);assert.equal(await runtimeAttestation(args),null);
  console.log('CA91 failed startup probe evidence',JSON.stringify({exitCode:failed.status,identity,authenticatedFallback:true,tamperedRejected:true,missingRejected:true}));
 }finally{if(old===undefined)delete process.env.PYTHONHOME;else process.env.PYTHONHOME=old;await rm(root,{recursive:true,force:true});}
});
