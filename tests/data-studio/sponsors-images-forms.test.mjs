import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {listImageFiles,readImageFile,validImageName} from '../../src/data-studio/services/image-files.mjs';
import {listDestinations} from '../../src/data-studio/services/destinations.mjs';
import {saveRecord,validateRecord} from '../../src/data-studio/services/references.mjs';
import {previewCsv,serializeCsv} from '../../src/data-studio/services/csv.mjs';
import {startDataStudio} from '../../scripts/data-studio/server.mjs';

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4////fwAJ+wP9KobjigAAAABJRU5ErkJggg==','base64');
test('direct files: list, bounded preview, no traversal or animation',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bb-image-test-'));
 try{
  await mkdir(join(root,'items'));await mkdir(join(root,'sponsors'));
  await writeFile(join(root,'items','potion.png'),png);await writeFile(join(root,'items','bad.png'),'not an image');
  await writeFile(join(root,'sponsors','guild.png'),png);
  await writeFile(join(root,'items','potion.webp'),Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=','base64'));
  await writeFile(join(root,'items','animated.webp'),Buffer.from('UklGRq4AAABXRUJQVlA4WAoAAAACAAAAAAAAAAAAQU5JTQYAAAAAAAAAAABBTk1GMAAAAAAAAAAAAAAAAAAAAGQAAAJWUDggGAAAADABAJ0BKgEAAQABQCYlpAADcAD+/PQAAEFOTUZKAAAAAAAAAAAAAAAAAAAAZAAAAFZQOCAyAAAANAEAnQEqAQABAAAAJiWgAANwAP7y63//+bA/9vP/BHoB///S4P/+lwf/9Lg/9KQAAAA=','base64'));
  const broken=Buffer.from(png);broken[45]^=255;await writeFile(join(root,'items','broken.png'),broken);
  assert.deepEqual(await listImageFiles('items',{assetRoot:root}),['potion.png','potion.webp']);
  assert.equal((await readImageFile('items','potion.png',{assetRoot:root})).mime,'image/png');
  await assert.rejects(readImageFile('items','bad.png',{assetRoot:root}));
  await assert.rejects(readImageFile('items','broken.png',{assetRoot:root}));
  assert.equal((await readImageFile('items','potion.webp',{assetRoot:root})).mime,'image/webp');
  await assert.rejects(readImageFile('items','animated.webp',{assetRoot:root}));
  await assert.rejects(readImageFile('items','../sponsors/guild.png',{assetRoot:root}));
  await assert.rejects(readImageFile('items','guild.png',{assetRoot:root}));
  for(const name of ['CON.png','con.png','x.svg','X.png','foo/bar.png','foo\\bar.png'])assert.equal(validImageName(name),false);
  if(process.platform!=='win32'){await symlink(join(root,'sponsors','guild.png'),join(root,'items','link.png'));await assert.rejects(readImageFile('items','link.png',{assetRoot:root}));}
  const destination=listDestinations()[0];
  const db={check:async()=>({role:'bb_test',database:'bb_test'}),query:async sql=>sql.includes('FROM public.destinations ORDER BY id')?{rows:[{...destination,name_key:null}],rowCount:1}:{rows:[],rowCount:0},close:async()=>{}};
  const web=await startDataStudio({port:0,db,imageOptions:{assetRoot:root}});
  try{
   assert.equal((await fetch(web.url+'api/image-files/items/potion.png/preview')).headers.get('content-type'),'image/png');
   assert.equal((await fetch(web.url+'api/image-files/items/bad.png/preview')).status,400);
   assert.equal((await fetch(web.url+'api/image-files/items/guild.png/preview')).status,404);
   const dest=await (await fetch(web.url+'api/destinations')).json();assert.deepEqual(dest,[{...destination,name_key:null}]);
  }finally{await web.close();}
 }finally{await rm(root,{recursive:true,force:true});}
});
test('sponsor direct references preserve legacy values and reject new invalid associations',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bb-sponsor-test-'));
 try{
  const origin=listDestinations()[0].id;
  const old={code:'guild',name_key:'sponsors.guild.name',description_key:'sponsors.guild.description',slogan_key:null,logo_file:'gone.png',origin_destination_id:origin,reach:'local'};
  const calls=[];
  const db={query:async(sql,params)=>{calls.push([sql,params]);if(sql.startsWith('SELECT DISTINCT'))return {rows:[]};if(sql==='SELECT id FROM public.destinations WHERE id=$1')return {rows:params[0]===origin?[{id:origin}]:[]};if(sql.startsWith('SELECT'))return {rows:[old]};return {rows:[{code:'guild'}],rowCount:1};}};
  const plan=await previewCsv(db,'sponsors','code;name_key\nguild;sponsors.guild.new_name',{assetRoot:root});
  assert.equal(plan.counts.update,1,JSON.stringify(plan));assert.equal(plan.entries[0].input.logo_file,'gone.png');assert.equal(plan.entries[0].input.description_key,old.description_key);
  await saveRecord(db,'sponsors',{code:'guild',name_key:'sponsors.guild.new_name'},'guild',{assetRoot:root});
  assert.doesNotMatch(calls.at(-1)[0],/logo_file/);
  await assert.rejects(saveRecord(db,'sponsors',{...old,logo_file:'new.png'},'guild',{assetRoot:root}),/indisponible/);
  await assert.rejects(saveRecord(db,'sponsors',{...old,origin_destination_id:'BB-D9999'},'guild',{assetRoot:root}),/destination inconnue/);
  assert.equal(validateRecord('sponsors',old).origin_destination_id,origin);
  const csv=serializeCsv('sponsors',[old]);assert.match(csv,/description_key;slogan_key;logo_file;origin_destination_id;reach/);
 }finally{await rm(root,{recursive:true,force:true});}
});
