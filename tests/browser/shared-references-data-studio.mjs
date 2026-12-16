import assert from 'node:assert/strict';
import {startDataStudio} from '../../scripts/data-studio/server.mjs';
const {chromium}=await import(process.env.BB_BROWSER_MODULE);
const legacy={code:'legacy_race',target:'character',metric:'race',operator:'eq',value:'unknown_species',archived:false};
const db={check:async()=>{},close:async()=>{},query:async(sql)=>({rows:sql.startsWith('SELECT code,target,metric,operator,value,archived')?[legacy]:[],rowCount:0})};
const studio=await startDataStudio({port:0,db});
let browser;
try{
 browser=await chromium.launch();
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(studio.url);
 await page.locator('button[data-table="conditions"]:not([disabled])').click();
 const row=page.locator('#rows tr').filter({hasText:'unknown_species'});
 await row.waitFor();
 assert.match(await row.textContent(),/Référence inconnue/);
 await row.getByRole('button',{name:'Modifier',exact:true}).click();
 await page.locator('#editor').waitFor();
 const picker=page.locator('[data-domain-value]');
 assert.equal(await picker.inputValue(),'unknown_species');
 assert.deepEqual(await picker.locator('option').evaluateAll(o=>o.map(x=>x.value)),['','human','orc','elf','dwarf','unknown_species']);
 await picker.selectOption('orc');
 assert.equal(await page.locator('#fields [name="value"]').inputValue(),'orc');
 await page.locator('#fields [name="metric"]').selectOption('role');
 assert.deepEqual(await picker.locator('option').evaluateAll(o=>o.map(x=>x.value)),['','lineman','thrower','catcher','blitzer','black-orc','wardancer','blocker','runner','troll-slayer']);
 await page.locator('#fields [name="metric"]').selectOption('skills');
 assert.deepEqual(await picker.locator('option').evaluateAll(o=>o.map(x=>x.value)),['','Block','Dodge','SureHands','Pass','Catch','Sprint','Leap','Tackle','ThickSkull','Dauntless','Frenzy']);
 assert.deepEqual(errors,[]);
 console.log('Data Studio: legacy reference visible; race, position and skill selectors verified');
}finally{
 if(browser)await browser.close();
 await studio.close();
}
