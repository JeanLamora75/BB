import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,mkdir,writeFile,readFile,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {localAssociationSecret,effectiveResourceEpoch,runtimeAttestation} from '../../src/portraits/por05-runtime.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
async function fixture(fn){
 const root=await realpath(await mkdtemp(join(tmpdir(),'bb-runtime-')));
 try{const repo=join(root,'repo'),cache=join(root,'cache');await mkdir(repo);await fn(repo,cache);}finally{await rm(root,{recursive:true,force:true});}
}
test('automatic secret is stable and rejects malformed or unsafe local credentials',()=>fixture(async(repo,cache)=>{
 const secret=await localAssociationSecret(cache,{repo});assert.match(secret,/^[a-f0-9]{64}$/);
 assert.equal(await localAssociationSecret(cache,{repo}),secret);
 const path=join(cache,'.bb-por05-association-secret-v1');
 if(process.platform!=='win32'){await chmod(path,0o644);assert.equal(await localAssociationSecret(cache,{repo}),null);await chmod(path,0o600);}
 await writeFile(path,'invalid');assert.equal(await localAssociationSecret(cache,{repo}),null);
}));
test('effective epoch includes actual resources, source and runtime identity',()=>fixture(async(repo)=>{
 const bundle=join(repo,'docs','architecture','por01','bundle'),scripts=join(repo,'scripts','portraits','v2');
 await mkdir(bundle,{recursive:true});await mkdir(scripts,{recursive:true});
 const c='a'.repeat(64),m='b'.repeat(64),asset=Buffer.from('resource');
 await writeFile(join(bundle,'catalogue-'+c+'.json'),'{}');
 await writeFile(join(bundle,'manifest-'+m+'.json'),JSON.stringify({resources:{'asset.bin':hash(asset)}}));
 await writeFile(join(repo,'asset.bin'),asset);await writeFile(join(scripts,'engine.py'),'x=1');
 const player={portrait_config:{provenance:{catalogueSha256:c,resourceManifestSha256:m}}};
 const get=runtimeIdentity=>effectiveResourceEpoch(player,{repo,runtimeIdentity});
 const epoch=await get('runtime1');assert.match(epoch,/^[a-f0-9]{64}$/);assert.equal(await get('runtime1'),epoch);assert.notEqual(await get('runtime2'),epoch);
 await writeFile(join(scripts,'engine.py'),'x=2');assert.notEqual(await get('runtime1'),epoch);
 await writeFile(join(repo,'asset.bin'),'tampered');assert.equal(await get('runtime1'),null);
}));
test('actual Python runtime attestation is stable and rejects unlocatable interpreter',()=>fixture(async(repo,cache)=>{
 const secret=await localAssociationSecret(cache,{repo}),python=process.env.BB_TEST_PYTHON||'python';
 const identity=await runtimeAttestation({repo,cacheRoot:cache,secret,python});assert.match(identity,/^[a-f0-9]{64}$/);
 assert.equal(await runtimeAttestation({repo,cacheRoot:cache,secret,python}),identity);
 assert.equal(await runtimeAttestation({repo,cacheRoot:cache,secret,python:join(repo,'missing-python')}),null);
 const envelope=JSON.parse(await readFile(join(cache,'.bb-por05-runtime-v1.json'),'utf8'));assert.match(envelope.mac,/^[a-f0-9]{64}$/);
}));
