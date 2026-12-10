import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { acquire, extract } from '../../scripts/data-studio/archive-core.mjs';
const files=['postgres.exe','initdb.exe','pg_ctl.exe','pg_isready.exe','pg_controldata.exe','psql.exe'].map(n=>['pgsql/bin/'+n,0]);
function zip(items=files){let offset=0;const local=[],central=[];for(const [name,attr] of items){const n=Buffer.from(name),d=Buffer.from('fixture'),c=crc32(d),l=Buffer.alloc(30),h=Buffer.alloc(46);l.writeUInt32LE(0x04034b50);l.writeUInt32LE(c,14);l.writeUInt32LE(d.length,18);l.writeUInt32LE(d.length,22);l.writeUInt16LE(n.length,26);h.writeUInt32LE(0x02014b50);h.writeUInt32LE(c,16);h.writeUInt32LE(d.length,20);h.writeUInt32LE(d.length,24);h.writeUInt16LE(n.length,28);h.writeUInt32LE(attr>>>0,38);h.writeUInt32LE(offset,42);local.push(l,n,d);central.push(h,n);offset+=l.length+n.length+d.length;}const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(items.length,8);end.writeUInt16LE(items.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...local,dir,end]);}
const spec=b=>({url:'https://invalid.example/fixture',sha256:createHash('sha256').update(b).digest('hex'),maxBytes:10000,archiveName:'postgresql-18.7-3-windows-x64-binaries.zip'});
async function fixture(t,b=zip()){const root=await mkdtemp(join(tmpdir(),'bb-archive-'));t.after(()=>rm(root,{recursive:true,force:true}));await mkdir(join(root,'archives'));await mkdir(join(root,'pgdata'));await writeFile(join(root,'pgdata','sentinel'),'keep');return {root,b,s:spec(b),dest:join(root,'archives','postgresql-18.7-3-windows-x64-binaries.zip')};}
test('refuses download without consent',async t=>{const {root,s}=await fixture(t);await assert.rejects(acquire(root,s,{fetcher:()=>assert.fail('network')}),/consent/);});
test('downloads fixture and reuses verified cache offline',async t=>{const {root,b,s}=await fixture(t);const p=await acquire(root,s,{consent:true,fetcher:async()=>new Response(b)});assert.deepEqual(await readFile(p),b);assert.equal(await acquire(root,s,{fetcher:()=>assert.fail('network')}),p);});
test('rejects bad digest without publishing',async t=>{const {root,s,dest}=await fixture(t);await assert.rejects(acquire(root,s,{consent:true,fetcher:async()=>new Response('bad')}),/invalid archive/);await assert.rejects(readFile(dest),{code:'ENOENT'});});
test('rejects excessive download',async t=>{const {root,s}=await fixture(t);await assert.rejects(acquire(root,{...s,maxBytes:2},{consent:true,fetcher:async()=>new Response('bad')}),/too large/);});
test('extracts fixture without touching pgdata and refuses overwrite',async t=>{const {root,b,s,dest}=await fixture(t);await writeFile(dest,b);const p=await extract(root,s);assert.equal(await readFile(join(p,'bin','postgres.exe'),'utf8'),'fixture');await assert.rejects(extract(root,s),/already exists/);assert.equal(await readFile(join(root,'pgdata','sentinel'),'utf8'),'keep');});
for(const [name,items] of [['traversal',[...files,['pgsql/../escape',0]]],['symlink',[...files,['pgsql/link',0xa0000000]]],['case collision',[...files,['pgsql/bin/POSTGRES.EXE',0]]],['reserved device',[...files,['pgsql/CON.txt',0]]],['missing executable',files.slice(1)]])test('rejects '+name,async t=>{const {root,b,s,dest}=await fixture(t,zip(items));await writeFile(dest,b);await assert.rejects(extract(root,s));assert.equal(await readFile(join(root,'pgdata','sentinel'),'utf8'),'keep');});
test('rejects linked staging directory',async t=>{const {root,b,s,dest}=await fixture(t);await writeFile(dest,b);await symlink(join(root,'pgdata'),join(root,'staging'),'junction');await assert.rejects(extract(root,s),/unsafe directory/);});

test('minimal deployment keeps libraries, resources and notices but skips optional applications',async t=>{
  const kept=['pgsql/bin/libpq.dll','pgsql/lib/postgres.lib','pgsql/share/postgresql.conf.sample','pgsql/server_license.txt','pgsql/commandlinetools_3rd_party_licenses.txt'];
  const skipped=['pgsql/pgAdmin 4/runtime/pgAdmin4.exe','pgsql/bin/stackbuilder.exe','pgsql/doc/manual.html','pgsql/include/postgres.h'];
  const {root,b,s,dest}=await fixture(t,zip([...files,...[...kept,...skipped].map(n=>[n,0])]));
  await writeFile(dest,b);const p=await extract(root,s);
  for(const name of kept)assert.equal(await readFile(join(p,name.slice(6)),'utf8'),'fixture');
  for(const name of skipped)await assert.rejects(readFile(join(p,name.slice(6))),{code:'ENOENT'});
  assert.deepEqual(await readFile(dest),b);
});
test('excluded subtree still receives structural validation',async t=>{
  const {root,b,s,dest}=await fixture(t,zip([...files,['pgsql/pgAdmin 4/../escape',0]]));
  await writeFile(dest,b);await assert.rejects(extract(root,s),/unsafe entry name/);
});
test('missing psql prevents publication',async t=>{
  const {root,b,s,dest}=await fixture(t,zip(files.filter(([n])=>!n.endsWith('/psql.exe'))));
  await writeFile(dest,b);await assert.rejects(extract(root,s),/missing executable/);
});
