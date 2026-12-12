import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../../admin/data-studio/app.mjs',import.meta.url),'utf8');
test('CSV handlers are installed and catch synchronous and asynchronous errors',async()=>{
 const start=source.indexOf('function guarded(action){'),end=source.indexOf("el('csvTemplate').onclick=",start);
 assert.ok(start>=0&&end>start,'missing CSV guard');
 const host={hidden:true,textContent:''},messages=[];
 const guard=new Function('el','clearCsvDownload','status',source.slice(start,end)+';return guarded')(()=>host,h=>{h.hidden=true;},(...args)=>messages.push(args));
 let called=false;const result=guard(()=>{called=true;return 42;})();
 assert.equal(called,true);assert.equal(await result,42);
 await guard(()=>{throw Error('sync failure');})();assert.equal(host.hidden,false);assert.match(host.textContent,/sync failure/);
 await guard(async()=>{throw Error('async failure');})();assert.match(host.textContent,/async failure/);
 assert.equal(messages.length,2);
 for(const id of ['csvTemplate','csvAll','csvFiltered','csvFile','csvConfirm'])assert.ok(source.includes("el('"+id+"')."+(id==='csvFile'?'onchange':'onclick')+'=guarded('));
});
