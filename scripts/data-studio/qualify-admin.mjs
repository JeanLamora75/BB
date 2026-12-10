import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {startDataStudio} from './server.mjs';
import {parseCsv,serializeCsv} from '../../src/data-studio/services/csv.mjs';
const prefix='qa_'+randomUUID().replaceAll('-','');
const code=s=>prefix+'_'+s;
let db,web,token,stage='initialisation',passed=0;
const check=async(id,fn)=>{stage=id;await fn();passed++;console.log('[ADMIN-Q] '+id+' : OK');};
const ref=(table,id)=>'api/references/'+table+(id?'/'+id:'');
const csv=(table,action)=>'api/csv/'+table+'/'+action;
async function request(path,method='GET',data,expected=200,extra={}){
 const headers={'x-bb-token':token??'',...extra};
 if(data!==undefined)headers['Content-Type']='application/json';
 const response=await fetch(web.url+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
 const text=await response.text();
 assert.equal(response.status,expected,method+' '+path+' : HTTP '+response.status+' attendu '+expected);
 return response.headers.get('content-type')?.includes('application/json')?JSON.parse(text):text;
}
const sponsor=(s,name='test.'+s)=>({code:code(s),name_key:name});
const objective={code:code('objective'),sponsor_code:code('parent'),name_key:'test.objective',metric:'opponent_deaths',scope:'match',reward_policy:'best_tier'};
const rows=async table=>(await request(ref(table))).filter(r=>r.code.startsWith(prefix+'_'));
const find=async(table,s)=>(await rows(table)).find(r=>r.code===code(s));
const preview=(table,text)=>request(csv(table,'preview'),'POST',{text});
const confirm=(table,text,plan,expected=200)=>request(csv(table,'confirm'),'POST',{text,fingerprint:plan.fingerprint},expected);
try{
 await prepareCluster({verifyOnly:true});
 await createPostgresRuntime().resume();
 db=await createDatabase('test');
 assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 // Only this verified pool is injected; never launch the default app pool.
 web=await startDataStudio({port:0,db});
 console.log('[ADMIN-Q] bb_test / bb_test uniquement : '+prefix);
 await check('A01 routes et securite',async()=>{
  assert.match(await request(''),/BB DATA STUDIO/);
  const c=await request('api/config');token=c.token;
  assert.equal(Object.keys(c.config).length,8);
  await request(ref('sim_teams'),'GET',undefined,404);
  await request('api/config','GET',undefined,403,{Origin:'https://example.invalid'});
  await request(ref('sponsors'),'POST',sponsor('denied'),403,{'x-bb-token':'invalid'});
  await request(csv('sponsors','template'),'GET',undefined,403,{'x-bb-token':'invalid'});
  await request('src/data-studio/database.mjs','GET',undefined,404);
 });
 await check('A02 creation et lecture des huit referentiels',async()=>{
  const definitions=[
   ['triggers',{code:code('trigger'),type:'daily'}],
   ['conditions',{code:code('condition'),metric:'eligible',operator:'eq',value:true}],
   ['sponsors',sponsor('parent')],
   ['effects',{code:code('effect'),type:'health_delta',target:'character',value:-10,duration_matches:null}],
   ['resolutions',{code:code('resolution'),method:'dice',dice_sides:6}],
   ['items',{code:code('item'),name_key:'test.item',kind:'consumable',resolution_code:code('resolution'),price:100}],
   ['events',{code:code('event'),trigger_code:code('trigger'),condition_code:code('condition'),resolution_code:code('resolution'),probability:5,cooldown_days:7,name_key:'test.event'}],
   ['objectives',objective]
  ];
  for(const [table,input] of definitions){await request(ref(table),'POST',input,201);const actual=(await rows(table)).find(r=>r.code===input.code);assert.deepEqual(actual,input);}
 });
 await check('A03 modification duplication suppression et code stable',async()=>{
  await request(ref('sponsors'),'POST',sponsor('copy'),201);
  await request(ref('sponsors',code('copy')),'PUT',sponsor('copy','modified'));
  assert.equal((await find('sponsors','copy')).name_key,'modified');
  await request(ref('sponsors',code('copy')),'PUT',sponsor('renamed'),400);
  await request(ref('sponsors'),'POST',sponsor('copy'),409);
  await request(ref('sponsors',code('copy')),'DELETE');
  assert.equal(await find('sponsors','copy'),undefined);
 });
 await check('A04 dependances et refus FK',async()=>{
  const groups=await request(ref('sponsors',code('parent'))+'/dependencies');
  assert.ok(groups.some(g=>g.codes.includes(objective.code)));
  await request(ref('sponsors',code('parent')),'PUT',sponsor('parent','changed'),409);
  assert.equal((await find('sponsors','parent')).name_key,'test.parent');
  await request(ref('sponsors',code('parent')),'PUT',sponsor('parent','changed'),200,{'x-bb-confirm-shared':'yes'});
  await request(ref('sponsors',code('parent')),'DELETE',undefined,409);
  await request(ref('objectives'),'POST',{...objective,code:code('invalid_fk'),sponsor_code:code('missing')},409);
 });
 await check('A05 validation des types et champs',async()=>{
  await request(ref('items'),'POST',{code:code('bad'),name_key:'test.bad',kind:'consumable',resolution_code:code('resolution'),price:-1},400);
  await request(ref('sponsors'),'POST',{...sponsor('bad'),hidden:true},400);
  await request(ref('conditions'),'POST',{code:code('bad'),metric:'x',operator:'eq',value:{}},400);
 });
 await check('C01 modeles et exports huit referentiels',async()=>{
  const {config}=await request('api/config');
  for(const [table,d] of Object.entries(config)){
   const template=parseCsv(await request(csv(table,'template')));
   assert.deepEqual(template,[['code',...Object.keys(d.fields)]]);
   const exported=await request(csv(table,'export'));
   // Only reimport our own rows; never submit existing fixtures from other tests.
   const selected=parseCsv(exported).filter((r,i)=>i===0||r[0].startsWith(prefix+'_'));
   assert.ok(selected.length>1);
   const p=await preview(table,serializeCsv(table,await rows(table)));
   assert.equal(p.counts.error,0);assert.equal(p.counts.unchanged,(await rows(table)).length);
  }
 });
 await check('C02 apercu sans ecriture et import complet',async()=>{
  await request(ref('sponsors'),'POST',sponsor('keep'),201);
  await request(ref('sponsors'),'POST',sponsor('unchanged'),201);
  const text=serializeCsv('sponsors',[sponsor('parent','csv.changed'),sponsor('new','é;"texte"\nligne'),sponsor('unchanged')]);
  const p=await preview('sponsors',text);
  assert.deepEqual(p.counts,{add:1,update:1,unchanged:1,error:0});
  assert.ok(p.entries[0].warnings.some(w=>w.includes('Donnée partagée')));
  assert.equal(await find('sponsors','new'),undefined);
  assert.equal((await find('sponsors','parent')).name_key,'changed');
  assert.deepEqual(await confirm('sponsors',text,p),p.counts);
  assert.equal((await find('sponsors','new')).name_key,'é;"texte"\nligne');
  assert.equal((await find('sponsors','parent')).name_key,'csv.changed');
  assert.ok(await find('sponsors','keep'));
  const replay=await preview('sponsors',text);assert.equal(replay.counts.unchanged,3);
 });
 await check('C03 erreurs bloquantes et relations',async()=>{
  const text='code;name_key\n'+code('blocked')+';valid\n'+code('blocked')+';duplicate';
  const p=await preview('sponsors',text);assert.equal(p.counts.error,1);
  await confirm('sponsors',text,p,400);assert.equal(await find('sponsors','blocked'),undefined);
  const bad=serializeCsv('items',[{code:code('invalid'),name_key:'test.invalid',kind:'equipment',resolution_code:code('missing'),price:1}]);
  assert.equal((await preview('items',bad)).counts.error,1);
  await request(csv('sponsors','preview'),'POST',{text:'wrong;header\nx;y'},400);
  await request(csv('sponsors','preview'),'POST',{text:'code;name_key\nx;"bad'},400);
 });
 await check('C04 apercu perime et rejeu',async()=>{
  const text=serializeCsv('sponsors',[sponsor('stale')]);const p=await preview('sponsors',text);
  await request(ref('sponsors'),'POST',sponsor('stale','other'),201);
  await confirm('sponsors',text,p,409);
  assert.equal((await find('sponsors','stale')).name_key,'other');
 });
 await check('C05 rollback reel apres premiere ecriture',async()=>{
  // Force a real DB error on second insert after a successful first insert.
  // U+0000 is encoded as JSON escape in a scalar string: CSV parser sees no raw NUL,
  // but PostgreSQL jsonb rejects the decoded escape with SQLSTATE 22P05.
  const text=serializeCsv('conditions',[
   {code:code('atomic_first'),metric:'eligible',operator:'eq',value:true},
   {code:code('atomic_second'),metric:'eligible',operator:'eq',value:'\u0000'}
  ]);
  const p=await preview('conditions',text);assert.equal(p.counts.add,2);
  const response=await fetch(web.url+csv('conditions','confirm'),{method:'POST',headers:{'x-bb-token':token,'Content-Type':'application/json'},body:JSON.stringify({text,fingerprint:p.fingerprint}),signal:AbortSignal.timeout(30000)});
  await response.text();assert.ok([400,409,500].includes(response.status));
  assert.equal(await find('conditions','atomic_first'),undefined);
  assert.equal(await find('conditions','atomic_second'),undefined);
 });
 console.log('[ADMIN-Q] '+passed+'/10 controles HTTP/PostgreSQL : OK');
}catch(e){console.error('[ADMIN-Q] ECHEC '+stage+' : '+(e instanceof assert.AssertionError?e.message:'operation non confirmee'));process.exitCode=1;}
finally{if(web)await web.close();else if(db)await db.close();}
