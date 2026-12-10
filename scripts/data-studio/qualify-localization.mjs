import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mkdtemp,cp,readFile,readdir,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {startDataStudio} from './server.mjs';
import {tableNames} from './schema-core.mjs';
import {createContentLanguage} from '../../admin/data-studio/components/content-language.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const base=join(root,'locales'),config=join(root,'admin','data-studio','config','localization.json');
let db,web,token,temp,options,stage='initialisation',passed=0,originalHash,before;
const check=async(id,fn)=>{stage=id;await fn();passed++;console.log('[LOC-Q] '+id+' : OK');};
const hash=x=>createHash('sha256').update(x).digest('hex');
async function filesHash(dir){
 const h=createHash('sha256');
 async function walk(path,prefix=''){for(const e of (await readdir(path,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=join(path,e.name),name=prefix+e.name;
  if(e.isDirectory())await walk(p,name+'/');else if(e.isFile())h.update(JSON.stringify([name,hash(await readFile(p))]));else throw Error('Entrée non régulière : '+name);
 }}
 await walk(dir);return h.digest('hex');
}
async function snapshot(){
 const {rows}=await db.query("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public' ORDER BY tablename");
 assert.deepEqual(rows.map(r=>r.tablename),[...tableNames].sort());
 const h=createHash('sha256');
 for(const {tablename} of rows){
  assert.match(tablename,/^[a-z_]+$/);
  const x=await db.query('SELECT to_jsonb(t)::text AS row FROM public.'+tablename+' t ORDER BY 1');
  h.update(JSON.stringify([tablename,x.rows.map(r=>r.row)]));
 }
 return h.digest('hex');
}
async function req(path,method='GET',data,expected=200,override=token){
 const headers={'x-bb-token':override??''};if(data!==undefined)headers['Content-Type']='application/json';
 const r=await fetch(web.url+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(60000)});
 const bytes=Buffer.from(await r.arrayBuffer()),type=r.headers.get('content-type')??'';
 const v=type.includes('application/json')?JSON.parse(bytes.toString('utf8')):bytes;
 assert.equal(r.status,expected,JSON.stringify({path,method,status:r.status,error:v?.error}));return v;
}
async function start(){
 db=await createDatabase('test');assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 web=await startDataStudio({port:0,db,localizationOptions:options});
 token=(await req('api/config')).token;
}
const catalog=()=>req('api/localization/catalog');
const change=(key,language,value,revision,operation='set',expected=200)=>req('api/localization','POST',{key,language,value,revision,operation},expected);
const resolve=(language,messages)=>req('api/localization/resolve','POST',{language,messages});
const preview=text=>req('api/localization/csv/preview','POST',{text});
const confirm=(text,p,expected=200)=>req('api/localization/csv/confirm','POST',{text,fingerprint:p.fingerprint},expected);
const key='items.qualification_'+randomUUID().replaceAll('-','');
try{
 originalHash=await filesHash(base);
 await check('U01 17 tests unitaires',async()=>{
  const t=spawnSync(process.execPath,['--test','tests/data-studio/localization.test.mjs','tests/data-studio/translation-manager.test.mjs','tests/data-studio/translation-csv.test.mjs','tests/data-studio/localization-integration.test.mjs'],{cwd:root,stdio:'inherit',windowsHide:true,timeout:120000});
  assert.equal(t.status,0);
 });
 stage='initialisation bb_test et catalogues temporaires';
 await prepareCluster({verifyOnly:true});await createPostgresRuntime().resume();
 temp=await realpath(await mkdtemp(join(tmpdir(),'bb-loc-q-')));
 await cp(base,join(temp,'locales'),{recursive:true,errorOnExist:true,force:false});await cp(config,join(temp,'config.json'));
 options={configFile:pathToFileURL(join(temp,'config.json')),localeRoot:pathToFileURL(join(temp,'locales')+'/')};
 await start();
 before=await snapshot();console.log('[LOC-Q] SHA256 bb_test avant : '+before);
 await check('L01 routes securisees et fichiers statiques',async()=>{
  for(const path of ['api/localization','api/localization/catalog','api/localization/business','api/localization/csv/export'])await req(path,'GET',undefined,403,'invalid');
  await req('api/localization/resolve','POST',{language:'en',messages:[]},403,'invalid');
  assert.match((await req('components/content-language.mjs')).toString(),/createContentLanguage/);
  assert.match((await req('editors/localization.mjs')).toString(),/attachLocalization/);
  assert.match((await req('')).toString(),/contentLanguage/);
 });
 await check('L02 catalogues et couverture SQL lecture seule',async()=>{
  const p=await catalog();assert.equal(p.config.defaultLanguage,'en');
  const business=await req('api/localization/business');
  assert.ok(business.rows.length>=p.rows.length);
  for(const {name_key} of (await db.query("SELECT name_key FROM public.items UNION SELECT name_key FROM public.events UNION SELECT name_key FROM public.sponsors UNION SELECT name_key FROM public.objectives")).rows)
   assert.ok(business.rows.some(r=>r.key===name_key)||business.invalidKeys.some(r=>r.name_key===name_key));
 });
 await check('L03 repli EN, cle technique, variables et pluriels',async()=>{
  let p=await catalog();await change(key,'en','Qualification {count}',p.revision);
  let result=await resolve('fr',[{key,params:{count:2}},{key:key+'.absent'}]);
  assert.equal(result[0].text,'Qualification 2');assert.equal(result[0].source,'en');assert.equal(result[1].text,key+'.absent');
  const [en,fr]=await Promise.all([resolve('en',[{key:'laboratory.potions',params:{count:2}}]),resolve('fr',[{key:'laboratory.potions',params:{count:2}}])]);
  assert.equal(en[0].text,'2 potions remaining');assert.equal(fr[0].text,'2 potions restantes');
 });
 await check('L04 edition, apercu, rejet et revision',async()=>{
  const p=await catalog(),old=await filesHash(join(temp,'locales'));
  const v=await req('api/localization/preview','POST',{key,language:'fr',value:'Brouillon {count}',params:{count:3}});assert.equal(v.text,'Brouillon 3');
  assert.equal(await filesHash(join(temp,'locales')),old);
  await change(key,'fr','Invalide',p.revision,'set',400);
  assert.equal(await filesHash(join(temp,'locales')),old);
  await change(key,'fr','Qualification FR {count}',p.revision);
  await change(key,'fr','Périmé {count}',p.revision,'set',409);
  assert.equal((await resolve('fr',[{key,params:{count:1}}]))[0].text,'Qualification FR 1');
 });
 await check('L05 CSV BOM, cellules vides, pluriels, import et erreurs',async()=>{
  const template=await req('api/localization/csv/template');assert.equal(template.subarray(0,3).toString('hex'),'efbbbf');assert.match(template.toString(),/key;en;fr/);
  const exported=await req('api/localization/csv/export?domain=items');assert.ok(exported.toString().includes(key));
  const csv='key;en;fr\n'+key+';Updated {count};\n'+key+'_plural.one;{count} item;{count} objet\n'+key+'_plural.other;{count} items;{count} objets\n';
  const old=await filesHash(join(temp,'locales')),p=await preview(csv);assert.equal(p.counts.error,0);assert.equal(await filesHash(join(temp,'locales')),old);
  await confirm(csv,p);assert.equal((await resolve('fr',[{key,params:{count:1}}]))[0].text,'Qualification FR 1');
  assert.equal((await resolve('fr',[{key:key+'_plural',params:{count:2}}]))[0].text,'2 objets');
  await confirm(csv,p,409);
  const invalid='key;en;fr\n'+key+';No variable;\n'+key+'_invalid;New;Nouveau\n';
  const q=await preview(invalid),after=await filesHash(join(temp,'locales'));assert.ok(q.counts.error);await confirm(invalid,q,400);assert.equal(await filesHash(join(temp,'locales')),after);
 });
 await check('L06 persistance apres fermeture et nouveau serveur HTTP',async()=>{
  const saved=await filesHash(join(temp,'locales'));await web.close();web=null;db=null;await start();
  assert.equal(await filesHash(join(temp,'locales')),saved);
  assert.equal((await resolve('en',[{key,params:{count:4}}]))[0].text,'Updated 4');
  assert.equal((await resolve('fr',[{key:key+'_plural',params:{count:2}}]))[0].text,'2 objets');
 });
 await check('L07 changement de langue navigateur sans appel metier',async()=>{
  const calls=[],select={value:'',replaceChildren(){},onchange:null};
  // Exercise the real browser module with a tiny DOM adapter, no browser automation.
  const oldOption=globalThis.Option;globalThis.Option=class{constructor(label,value){this.label=label;this.value=value;}};
  try{
   const c=createContentLanguage({api:async path=>{calls.push(path);return req(path.slice(1));},select,status:()=>{}});
   await c.refresh();
   const state=Object.freeze({health:100,stock:2,treasury:2500});
   select.value='en';select.onchange();assert.equal(c.message('laboratory.potions',{count:state.stock}).text,'2 potions remaining');
   select.value='fr';select.onchange();assert.equal(c.message('laboratory.potions',{count:state.stock}).text,'2 potions restantes');
   assert.deepEqual(calls,['/api/localization/catalog']);assert.deepEqual(state,{health:100,stock:2,treasury:2500});
  }finally{if(oldOption===undefined)delete globalThis.Option;else globalThis.Option=oldOption;}
 });
 await check('L08 integrite des 22 tables bb_test',async()=>{const after=await snapshot();console.log('[LOC-Q] SHA256 bb_test apres : '+after);assert.equal(after,before);});
 await check('L09 catalogues reels intacts',async()=>{const after=await filesHash(base);assert.equal(after,originalHash);assert.equal(hash(await readFile(config)),hash(await readFile(join(temp,'config.json'))));console.log('[LOC-Q] SHA256 catalogues reels : '+after);});
 console.log('[LOC-Q] '+passed+'/10 groupes : OK');
}catch(e){console.error('[LOC-Q] ECHEC '+stage+' : '+(e instanceof assert.AssertionError?e.message:e.code??e.message));process.exitCode=1;}
finally{
 try{if(web)await web.close();else if(db)await db.close();}finally{if(temp)await rm(temp,{recursive:true,force:true});}
}
