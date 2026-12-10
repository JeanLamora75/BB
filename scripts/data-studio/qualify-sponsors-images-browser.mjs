import assert from 'node:assert/strict';
import {mkdtemp,cp,mkdir,writeFile,rm,readFile,realpath} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {withTransaction} from '../../src/data-studio/transaction.mjs';
import {startDataStudio} from './server.mjs';
import {parseCsv} from '../../src/data-studio/services/csv.mjs';

export async function qualifySponsorsImagesBrowser(options){
 const {chromium}=await import(pathToFileURL(process.env.BB_BROWSER_MODULE).href);
 const {Pool}=(await import('pg')).default;
 const pool=new Pool({...options,database:'bb_test',user:'bb_test',password:'fixture-only-123',max:4});
 const db={check:async()=>{const {rows:[r]}=await pool.query('SELECT current_user AS role,current_database() AS database');assert.deepEqual(r,{role:'bb_test',database:'bb_test'});return r;},query:(s,v)=>pool.query(s,v),transaction:fn=>withTransaction(pool,fn),close:()=>pool.end()};
 const temp=await realpath(await mkdtemp(join(tmpdir(),'bb-browser-')));
 let web,browser;
 try{
  const repo=fileURLToPath(new URL('../../',import.meta.url));
  await cp(join(repo,'locales'),join(temp,'locales'),{recursive:true});
  await cp(join(repo,'admin/data-studio/config/localization.json'),join(temp,'config.json'));
  const root=join(temp,'assets');await mkdir(join(root,'items'),{recursive:true});await mkdir(join(root,'sponsors'));
  // Test fixtures only, outside versioned assets and real catalogs.
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4////fwAJ+wP9KobjigAAAABJRU5ErkJggg==','base64');
  await writeFile(join(root,'items','potion.png'),png);await writeFile(join(root,'sponsors','guild.png'),png);
  web=await startDataStudio({port:0,db,imageOptions:{assetRoot:root},localizationOptions:{configFile:pathToFileURL(join(temp,'config.json')),localeRoot:pathToFileURL(join(temp,'locales')+'/')}});
  browser=await chromium.launch({headless:true});const page=await browser.newPage({acceptDownloads:true});
  page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const field=k=>page.locator('#fields [name="'+k+'"]');
  const status=pattern=>page.locator('#status').filter({hasText:pattern}).waitFor({state:'visible'});
  const loaded=async(count)=>{const end=Date.now()+15000;while(Date.now()<end){const sizes=await page.locator('.asset-preview').evaluateAll(nodes=>nodes.map(i=>i.naturalWidth));if(sizes.length===count&&sizes.every(n=>n===1))return;await new Promise(r=>setTimeout(r,100));}throw Error('Aperçu graphique non chargé');};
  const save=async()=>{await page.locator('#form [type=submit]').click();await page.locator('#editor').waitFor({state:'hidden'});await status(/^Enregistré$/);};
  const text=(k,l)=>page.locator('[data-sponsor-text="'+k+'"][data-language="'+l+'"]');
  const row=async(t,code)=>(await db.query('SELECT * FROM public.'+t+' WHERE code=$1',[code])).rows[0];
  const open=async()=>{await page.locator('#new').click();await page.locator('#editor').waitFor({state:'visible'});};
  const nav=async t=>{await page.locator('[data-table="'+t+'"]').click();await page.locator('[data-table="'+t+'"][aria-current=true]').waitFor();await status(/enregistrement\(s\)/);};
  for(const [asset,mime] of [['slate-studio.mjs','text/javascript'],['slate-studio.css','text/css'],['components/sponsor-view.mjs','text/javascript']]){
   const response=await fetch(web.url+asset);assert.equal(response.status,200,asset);assert.ok(response.headers.get('content-type').startsWith(mime),asset);
  }
  await page.goto(web.url);
  try{await status(/enregistrement\(s\)/);}catch(e){throw Error('Initialisation navigateur : '+JSON.stringify({errors,status:await page.locator('#status').textContent()}),{cause:e});}
  await open();const sponsor=await field('code').inputValue();
  await page.locator('#businessName').fill('Browser sponsor');
  await text('description_key','en').fill('Description; with "quotes"');await text('description_key','fr').fill('Description française');
  await text('slogan_key','en').fill('Win today');await text('slogan_key','fr').fill('Gagner aujourd’hui');
  await field('logo_file').selectOption('guild.png');await loaded(1);
  const destination=await field('origin_destination_id').locator('option').nth(1).getAttribute('value');
  await field('origin_destination_id').selectOption(destination);await field('reach').selectOption('regional');await save();
  const original=await row('sponsors',sponsor);assert.equal(original.logo_file,'guild.png');assert.equal(original.origin_destination_id,destination);assert.equal(original.reach,'regional');
  const catalog=await (await fetch(web.url+'api/config')).json();const req=async(path,body)=>{const r=await fetch(web.url+path,{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':catalog.token},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
  const locales=JSON.parse(await readFile(join(temp,'locales/fr/sponsors.json'),'utf8'));
  assert.equal(locales[sponsor].description,'Description française');assert.equal(locales[sponsor].slogan,'Gagner aujourd’hui');
  const sponsorRow=page.locator('#rows tr').filter({hasText:'Browser sponsor'});
  await page.setViewportSize({width:1280,height:720});
  await sponsorRow.locator('.sp-name').click();
  const inspector=page.locator('.sp-inspector');
  await inspector.waitFor({state:'visible'});
  assert.match(await inspector.innerText(),/Browser sponsor/);
  await inspector.locator('.sp-relations').filter({hasNotText:'Chargement des relations…'}).waitFor();
  assert.doesNotMatch(await inspector.locator('.sp-relations').innerText(),/Relations indisponibles/);
  await inspector.getByRole('button',{name:'Fermer'}).click();
  await inspector.waitFor({state:'hidden'});
  assert.equal(await sponsorRow.locator('.sp-name').evaluate(n=>n===document.activeElement),true);
  await page.getByRole('button',{name:'Galerie',exact:true}).click();
  const card=page.locator('.sp-card').filter({hasText:'Browser sponsor'});
  await card.waitFor({state:'visible'});
  await card.locator('img:not([hidden])').waitFor();
  await card.click();await inspector.waitFor({state:'visible'});
  await inspector.getByRole('button',{name:'Modifier'}).click();
  await page.locator('#editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#fields .sp-editor-section').count(),4);
  assert.equal(await text('slogan_key','fr').inputValue(),'Gagner aujourd’hui');
  await page.locator('#cancel').click();
  await page.locator('#editor').waitFor({state:'hidden'});
  await page.locator('#ds-theme-toggle').click();
  assert.equal(await page.locator('html').getAttribute('data-studio-theme'),'dark');
  await page.locator('#ds-theme-toggle').click();
  await page.getByRole('button',{name:'Catalogue',exact:true}).click();
  await inspector.getByRole('button',{name:'Fermer'}).click();
  await sponsorRow.getByRole('button',{name:'Dupliquer'}).click();await page.locator('#editor').waitFor({state:'visible'});const copy=await field('code').inputValue();assert.notEqual(copy,sponsor);
  assert.equal(await text('description_key','fr').inputValue(),'Description française');await page.locator('#businessName').fill('Browser duplicate');await save();
  assert.equal((await row('sponsors',copy)).logo_file,'guild.png');assert.notEqual((await row('sponsors',copy)).description_key,original.description_key);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM objectives WHERE sponsor_code=$1',[copy])).rows[0].n,0);
  // CSV template/global/filtered via real downloads. Compare decoded rows, not display order.
  async function download(id){const wait=page.waitForEvent('download');await page.locator('#'+id).click();const d=await wait;return parseCsv(await readFile(await d.path(),'utf8'));}
  const template=await download('csvTemplate');assert.deepEqual(template[0],['code','name_key','description_key','slogan_key','logo_file','origin_destination_id','reach']);
  const global=await download('csvAll');await page.locator('#search').fill('Browser sponsor');const filtered=await download('csvFiltered');
  assert.deepEqual(filtered[0],global[0]);assert.deepEqual(filtered.slice(1),global.slice(1).filter(r=>r[0]===sponsor));await page.locator('#search').fill('');
  // Historical CSV through browser preview/confirm, preserves new fields.
  await page.locator('#csvFile').setInputFiles({name:'legacy.csv',mimeType:'text/csv',buffer:Buffer.from('code;name_key\n'+sponsor+';'+original.name_key+'\n'+sponsor+'_legacy;sponsors.legacy.name')});
  await page.locator('#csvPanel').waitFor({state:'visible'});await page.locator('#csvConfirm').click();await status(/^Import terminé/);
  assert.equal((await row('sponsors',sponsor)).logo_file,'guild.png');assert.equal((await row('sponsors',sponsor+'_legacy')).logo_file,null);
  await nav('items');await open();const item=await field('code').inputValue();await page.locator('#businessName').fill('Browser item');
  await field('kind').selectOption('consumable');await field('resolution_code').selectOption('fixture_resolution');await field('price').fill('20');
  await field('icon_file').selectOption('potion.png');await loaded(2);await save();
  const oldItem=await row('items',item);assert.equal(oldItem.icon_file,'potion.png');assert.equal(oldItem.illustration_file,null);
  const itemRow=page.locator('#rows tr').filter({hasText:'Browser item'});
  await itemRow.locator('.sp-name').click();
  await inspector.waitFor({state:'visible'});
  assert.match(await inspector.innerText(),/Browser item/);
  assert.match(await inspector.innerText(),/Résolution/);
  await inspector.locator('.sp-logo[data-image-source="icon-fallback"]').waitFor();
  await inspector.getByRole('button',{name:'Tester l’objet'}).click();
  await page.locator('#editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#fields .sp-editor-section').count(),3);
  await page.locator('#itemPreview [data-consume]').waitFor({state:'visible'});
  await page.locator('#itemPreview [data-equip]').waitFor({state:'hidden'});
  await page.locator('#cancel').click();
  await page.locator('#editor').waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Galerie',exact:true}).click();
  const itemCard=page.locator('.sp-card').filter({hasText:'Browser item'});
  await itemCard.locator('.sp-logo[data-image-source="icon-fallback"]').waitFor();
  await itemCard.click();await inspector.waitFor({state:'visible'});
  await inspector.getByRole('button',{name:'Fermer'}).click();
  await page.getByRole('button',{name:'Catalogue',exact:true}).click();
  await page.locator('#search').fill('Browser item');
  const itemFiltered=await download('csvFiltered');
  assert.equal(itemFiltered.length,2);assert.equal(itemFiltered[1][0],item);
  await page.locator('#search').fill('');

  const oldCsv='code;name_key;kind;resolution_code;price\n'+[item,oldItem.name_key,'consumable','fixture_resolution','25'].join(';');
  const preview=await req('api/csv/items/preview',{text:oldCsv});assert.equal(preview.data.counts.update,1);assert.equal(preview.data.entries[0].input.icon_file,'potion.png');
  assert.equal((await req('api/csv/items/confirm',{text:oldCsv,fingerprint:preview.data.fingerprint})).status,200);assert.equal((await row('items',item)).icon_file,'potion.png');
  const full=(await download('csvAll'))[0];assert.deepEqual(full,['code','name_key','kind','resolution_code','price','icon_file','illustration_file']);
  // Stale preview after file content changes (missing now) must be rejected; old reference remains.
  const changed=oldCsv.replace(';25',';26');const plan=await req('api/csv/items/preview',{text:changed});
  await rm(join(root,'items','potion.png'));assert.equal((await req('api/csv/items/confirm',{text:changed,fingerprint:plan.data.fingerprint})).status,409);
  assert.equal((await row('items',item)).price,25);
  await page.locator('#search').fill('Browser item');await page.locator('#rows tr').filter({hasText:'Browser item'}).getByRole('button',{name:'Modifier'}).click();
  await page.locator('#editor').waitFor({state:'visible'});await page.locator('.asset-placeholder').first().waitFor({state:'visible'});await field('price').fill('27');await save();
  assert.equal((await row('items',item)).icon_file,'potion.png');assert.equal((await row('items',item)).price,27);
  // Full CSV explicit unlink, and invalid new reference rejected before commit.
  const fullCsv=full.join(';')+'\n'+[item,oldItem.name_key,'consumable','fixture_resolution','27','',''].join(';');
  const unlink=await req('api/csv/items/preview',{text:fullCsv});assert.equal(unlink.data.counts.update,1);assert.equal((await req('api/csv/items/confirm',{text:fullCsv,fingerprint:unlink.data.fingerprint})).status,200);assert.equal((await row('items',item)).icon_file,null);
  const bad=fullCsv.replace(/;;$/,';unknown.png;');const rejected=await req('api/csv/items/preview',{text:bad});assert.equal(rejected.data.counts.error,1);
  await nav('objectives');
  const objectiveRow=page.locator('#rows tr[data-sponsor-code="fixture_objective"]');
  await objectiveRow.locator('.sp-name').click();
  await inspector.waitFor({state:'visible'});
  await inspector.locator('.sp-tier').filter({hasText:'fixture_effect'}).waitFor();
  assert.match(await inspector.innerText(),/Seuil 1/);
  await inspector.getByRole('button',{name:'Tester l’objectif'}).click();
  await page.locator('#editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#fields .sp-editor-section').count(),3);
  assert.equal(await page.locator('#objectiveEditor .reward-row').count(),1);
  await page.locator('#objectiveEditor [data-add]').click();
  assert.equal(await page.locator('#objectiveEditor .reward-row').count(),2);
  await page.getByRole('button',{name:'Retirer le palier 2'}).click();
  assert.equal(await page.locator('#objectiveEditor .reward-row').count(),1);
  await page.locator('#cancel').click();
  await page.locator('#editor').waitFor({state:'hidden'});
  await inspector.getByRole('button',{name:'Fermer'}).click();
  assert.equal(await objectiveRow.locator('.sp-name').evaluate(n=>n===document.activeElement),true);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM objective_rewards WHERE objective_code='fixture_objective'")).rows[0].n,1);
  assert.deepEqual(errors,[]);console.log('BROWSER/CSV: sponsor FR/EN, origin, logo, duplicate, downloads, legacy imports, item fallback, stale preview and explicit unlink OK');
 }finally{if(browser)await browser.close();if(web)await web.close();else await pool.end();await rm(temp,{recursive:true,force:true});}
}
