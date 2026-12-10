import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { distribution, validateDistribution, runtimePaths } from '../../scripts/data-studio/postgres-contract.mjs';

test('distribution matches the pinned contract',()=>{
  assert.equal(distribution.version,'18.7-3');
  assert.equal(distribution.sha256,'94467cc84fef454fd38706fe22596065bf3deab6e45e3514e8aeae5111db6523');
  assert.equal(distribution.archiveName,'postgresql-18.7-3-windows-x64-binaries.zip');
  assert.equal(distribution.maxBytes,450*1024*1024);
  assert.equal(distribution.port,55433);
  assert.equal(distribution.database,'bb');
  assert.equal(distribution.testDatabase,'bb_test');
  assert.ok(Object.isFrozen(distribution));
});
for (const [key,value] of Object.entries({version:'19',sha256:'0'.repeat(64),url:'https://example.org/postgres.zip',archiveName:'../postgres.zip',host:'0.0.0.0',port:5432,testDatabase:'bb',downloadRequiresConsent:false,autoUpdate:true,maxBytes:Infinity})) {
  test(`rejects altered ${key}`,()=>assert.throws(()=>validateDistribution({...distribution,[key]:value}),/Invalid distribution/));
}
test('rejects missing and extra fields',()=>{
  const {sha256,...missing}=distribution;
  assert.throws(()=>validateDistribution(missing));
  assert.throws(()=>validateDistribution({...distribution,secret:'not permitted'}));
});
test('paths are separate and confined lexically to runtime root',()=>{
  const root=resolve('fixture with spaces');
  const p=runtimePaths(root);
  assert.equal(p.root,join(root,'pgsql'));
  assert.equal(p.archive,join(p.archives,'postgresql-18.7-3-windows-x64-binaries.zip'));
  assert.equal(p.pgdata,join(p.root,'pgdata'));
  assert.equal(p.binaries,p.root);
  assert.notEqual(p.binaries,p.pgdata);
  for(const [key,value] of Object.entries(p)) if(key!=='root'&&key!=='binaries'){
    const rel=relative(p.root,value);
    assert.ok(rel && !rel.startsWith('..') && !isAbsolute(rel));
  }
  assert.ok(Object.isFrozen(p));
  assert.throws(()=>runtimePaths('relative'));
});
test('default paths are independent of working directory',()=>{
  assert.equal(runtimePaths().root,join(fileURLToPath(new URL('../../',import.meta.url)),'pgsql'));
});
test('runtime is excluded from Git at project root',()=>{
  const ignore=readFileSync(new URL('../../.gitignore',import.meta.url),'utf8');
  assert.ok(ignore.split(/\r?\n/).includes('/pgsql/'));
});
