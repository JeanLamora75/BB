import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const {chromium}=await import(process.env.BB_BROWSER_MODULE);

const server=spawn(process.execPath,['scripts/bb-lab-server.mjs','0'],{stdio:['ignore','pipe','inherit']});
let browser;
try{
 const url=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Match Lab startup timeout')),15000);
  let buffer='';
  server.stdout.on('data',chunk=>{
   buffer+=chunk;const match=buffer.match(/http:\/\/127\.0\.0\.1:\d+/);
   if(match){clearTimeout(timer);resolve(match[0]);}
  });
  server.once('error',e=>{clearTimeout(timer);reject(e);});
  server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exit '+code));});
 });
 browser=await chromium.launch();
 const context=await browser.newContext(),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,{},{timeout:60000});
 await page.waitForFunction(()=>document.querySelector('#team0').options.length===3);
 const cache=await page.evaluate(async()=>{
  const keys=await caches.keys();
  for(const name of keys){
   const c=await caches.open(name);
   if(await c.match('/dist/shared-references.generated.js')){
    const requests=await c.keys();
    if(requests.some(r=>/\/(?:lab|dist)\/world\//.test(new URL(r.url).pathname)))throw Error('World Lab must not be cached by Match Lab');
    return true;
   }
  }
  return false;
 });
 assert.equal(cache,true);
 const simulate=async()=>{
  await page.locator('#team0').selectOption({index:0});
  await page.locator('#team1').selectOption({index:1});
  await page.locator('#turns-per-half').fill('2');
  await page.locator('#run').click();
  await page.locator('#results').waitFor({state:'visible',timeout:120000});
  return page.locator('#final-score').textContent();
 };
 const online=await simulate();
 await context.setOffline(true);
 await page.reload();
 await page.waitForFunction(()=>document.querySelector('#team0').options.length===3);
 const offline=await simulate();
 assert.equal(offline,online);
 assert.deepEqual(errors,[]);
 console.log('Match Lab: generated module cached; deterministic simulation online and offline passed');
}finally{
 if(browser)await browser.close();
 if(server.exitCode===null){server.kill();await once(server,'exit');}
}
