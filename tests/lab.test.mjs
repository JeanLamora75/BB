import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {labConfig,labManifest} from '../dist/lab/config.js';
import {validateReplay} from '../dist/replay/replay.js';
import {hashCanonical} from '../dist/export/hash.js';
const config={teams:['H','O'],levels:['A','B'],seed:17,receiver:0};
const run=(...args)=>execFileSync(process.execPath,['scripts/bb-lab.mjs',...args],{encoding:'utf8'});
const fail=(...args)=>spawnSync(process.execPath,['scripts/bb-lab.mjs',...args],{encoding:'utf8'});
test('L07-A validates config and rejects unknown parameters',()=>{
 assert.deepEqual(labConfig(config),config);
 assert.equal(labManifest(config).qualification,'experimental');
 assert.deepEqual(labManifest(config).teams.map(t=>t.id),['H','O']);
 for(const bad of [null,[],{...config,seed:-1},{...config,seed:2**32},{...config,seed:1.5},{...config,seed:'17'},{...config,receiver:2},{...config,teams:['H','X']},{...config,levels:['A','D']},{...config,extra:true}])assert.throws(()=>labConfig(bad));
 assert.equal(labConfig({...config,seed:0xffffffff}).seed,0xffffffff);
});
test('L07-A CLI produces reproducible exports and validates imported replay',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bb-lab-'));
 try{
  const a=join(root,'a'),b=join(root,'b'),file=join(root,'config.json');
  await writeFile(file,JSON.stringify(config));
  const x=JSON.parse(run('run','--config',file,'--out',a));
  const y=JSON.parse(run('run','--teams','H,O','--levels','A,B','--seed','17','--receiver','0','--out',b));
  assert.equal(x.status,'success');assert.equal(x.combined,y.combined);
  const names=['ai.csv','archive.json','events.csv','fingerprints.json','manifest.json','players.csv','tactical.json','teams.csv'];
  assert.deepEqual((await readdir(a)).sort(),names);
  for(const name of names)assert.deepEqual(await readFile(join(a,name)),await readFile(join(b,name)));
  const archive=JSON.parse(await readFile(join(a,'archive.json'),'utf8'));
  validateReplay(archive.replay);
  const inspected=JSON.parse(run('inspect','--archive',join(a,'archive.json')));
  assert.equal(inspected.archiveHash,await hashCanonical(archive));assert.deepEqual(inspected.score,x.score);
  assert.equal(inspected.coverage,'observed-transitions');
  assert.equal(fail('run','--config',file,'--out',a).status,1);
  const original=await readFile(join(a,'archive.json'),'utf8');
  archive.replay.j0.score=[99,99];await writeFile(join(root,'bad.json'),JSON.stringify(archive));
  assert.equal(fail('inspect','--archive',join(root,'bad.json')).status,1);
  assert.equal(await readFile(join(a,'archive.json'),'utf8'),original);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('L07-A CLI rejects incomplete, duplicate and mixed options',()=>{
 for(const args of [
 ['run','--teams','H,O'],
 ['run','--config','missing.json','--teams','H,O','--out','ignored'],
 ['run','--teams','H,O','--teams','O,H'],
 ['inspect'],['unknown']
 ])assert.equal(fail(...args).status,1);
 assert.match(run('--help'),/BB Lab expérimental/);
});
