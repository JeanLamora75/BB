import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {mkdtemp,cp,readFile,readdir,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {startDataStudio} from './server.mjs';
import {tableNames} from './schema-core.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),base=join(root,'locales'),config=join(root,'admin','data-studio','config','localization.json');
const prefix='uiq_'+randomUUID().replaceAll('-','').slice(0,12);
let db,web,temp,rl,before,realHash,configHash;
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
 return db.transaction(async c=>{
  await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const {rows}=await c.query("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public' ORDER BY tablename");
  assert.deepEqual(rows.map(r=>r.tablename),[...tableNames].sort());
  const h=createHash('sha256');
  for(const {tablename} of rows){assert.match(tablename,/^[a-z_]+$/);
   const x=await c.query('SELECT to_jsonb(t)::text AS row FROM public.'+tablename+' t ORDER BY 1');
   h.update(JSON.stringify([tablename,x.rows.map(r=>r.row)]));
  }return h.digest('hex');
 });
}
async function verify(p){
 assert.match(p,/^lab_[a-f0-9]{32}$/,'Préfixe de session lab_ invalide');
 const get=async(sql,values)=>{const {rows}=await db.query(sql,values);assert.equal(rows.length,1,'Enregistrement absent ou ambigu');return rows[0];};
 const e=await get('SELECT trigger_code,condition_code,resolution_code,probability::float8 AS probability,cooldown_days,name_key FROM public.events WHERE code=$1',[prefix+'_event']);
 assert.deepEqual(e,{trigger_code:p+'_daily',condition_code:p+'_eligible',resolution_code:p+'_brawl',probability:.05,cooldown_days:7,name_key:'test.brawl'});
 const potion=await get('SELECT name_key,kind,resolution_code,price FROM public.items WHERE code=$1',[prefix+'_potion']);
 assert.deepEqual(potion,{name_key:'items.'+prefix+'_potion',kind:'consumable',resolution_code:p+'_potion',price:100});
 const talisman=await get('SELECT name_key,kind,resolution_code,price FROM public.items WHERE code=$1',[prefix+'_talisman']);
 assert.deepEqual(talisman,{name_key:'items.'+prefix+'_talisman',kind:'equipment',resolution_code:p+'_talisman',price:0});
 assert.equal((await get('SELECT name_key FROM public.sponsors WHERE code=$1',[prefix+'_sponsor'])).name_key,'test.sponsor');
 const o=await get('SELECT sponsor_code,name_key,metric,scope,reward_policy FROM public.objectives WHERE code=$1',[prefix+'_objective']);
 assert.deepEqual(o,{sponsor_code:prefix+'_sponsor',name_key:'test.objective',metric:'opponent_deaths',scope:'match',reward_policy:'best_tier'});
 const rewards=(await db.query('SELECT threshold,effect_code FROM public.objective_rewards WHERE objective_code=$1 ORDER BY threshold,sort_order',[prefix+'_objective'])).rows;
 assert.deepEqual(rewards,[{threshold:1,effect_code:p+'_reward_1'},{threshold:2,effect_code:p+'_reward_2'}]);
 console.log('[UI-Q] R05 definitions persistantes : OK '+prefix+' ; preuve de saisie navigateur a fournir');
}
try{
 realHash=await filesHash(base);configHash=hash(await readFile(config));
 await prepareCluster({verifyOnly:true});await createPostgresRuntime().resume();
 temp=await realpath(await mkdtemp(join(tmpdir(),'bb-ui-q-')));
 await cp(base,join(temp,'locales'),{recursive:true,errorOnExist:true,force:false});await cp(config,join(temp,'config.json'));
 db=await createDatabase('test');assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 web=await startDataStudio({port:0,db,localizationOptions:{configFile:pathToFileURL(join(temp,'config.json')),localeRoot:pathToFileURL(join(temp,'locales')+'/')}});
 const html=await (await fetch(web.url)).text();assert.match(html,/QUALIFICATION — bb_test/);
 console.log('[UI-Q] OUVRIR UNIQUEMENT : '+web.url);
 console.log('[UI-Q] Prefixe des nouvelles fiches : '+prefix);
 console.log('[UI-Q] Commandes : verifier <lab_prefix> | avant | apres | fin');
 console.log('[UI-Q] Ne pas modifier les anciennes fiches. Garder le BAT normal actif mais ne pas utiliser son navigateur.');
 rl=createInterface({input:process.stdin,output:process.stdout,terminal:true});
 rl.setPrompt('UI-Q> ');rl.prompt();
 for await(const line of rl){
  const [cmd,arg]=line.trim().split(/\s+/);
  if(cmd==='fin'||cmd==='exit')break;
  try{
   if(cmd==='verifier')await verify(arg??'');
   else if(cmd==='avant'){before=await snapshot();console.log('[UI-Q] SHA256 avant : '+before);}
   else if(cmd==='apres'){
    assert.ok(before,'Exécuter avant en premier');const after=await snapshot();
    console.log('[UI-Q] SHA256 apres : '+after);assert.equal(after,before);
    console.log('[UI-Q] R08 empreinte bb_test : OK ; observation navigateur a fournir');
   }else console.log('Commandes : verifier <lab_prefix> | avant | apres | fin');
  }catch(e){console.error('[UI-Q] ECHEC '+cmd+' : '+e.message);process.exitCode=1;}
  rl.prompt();
 }
}catch(e){console.error('[UI-Q] ECHEC : '+e.message);process.exitCode=1;}
finally{
 rl?.close();
 try{if(web)await web.close();else if(db)await db.close();}
 finally{
  if(temp)await rm(temp,{recursive:true,force:true});
  if(realHash){const after=await filesHash(base);assert.equal(after,realHash);assert.equal(hash(await readFile(config)),configHash);console.log('[UI-Q] Catalogues reels intacts : '+after);}
 }
}
