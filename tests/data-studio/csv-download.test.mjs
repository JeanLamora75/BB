import test from 'node:test';
import assert from 'node:assert/strict';
import {publishCsvDownload,clearCsvDownload} from '../../admin/data-studio/components/csv-download.mjs';
import {exportPlacesCsv} from '../../src/data-studio/services/places-csv.mjs';
import {parseCsv} from '../../src/data-studio/services/csv.mjs';
function fixture(){
 const host={children:[],hidden:true,replaceChildren(){this.children=[];},append(...nodes){for(const node of nodes)node.parent=this;this.children.push(...nodes);}};
 const events=[],urls={createObjectURL:blob=>{events.push(['create',blob.size]);return 'blob:'+events.length;},revokeObjectURL:url=>events.push(['revoke',url])};
 const doc={createElement:tag=>({tag,click(){assert.ok(this.parent===host);events.push(['click',this.href]);}})};
 return {host,events,options:{doc,urls}};
}
test('visible retry link stays usable until replacement',()=>{
 const f=fixture();publishCsvDownload('a;b\r\n','regions.csv',f.host,f.options);
 assert.equal(f.host.hidden,false);assert.equal(f.host.children[1].download,'regions.csv');
 assert.deepEqual(f.events.map(x=>x[0]),['create','click']);
 publishCsvDownload('code\r\n','items.csv',f.host,f.options);
 assert.deepEqual(f.events.map(x=>x[0]),['create','click','revoke','create','click']);
 clearCsvDownload(f.host);assert.equal(f.host.hidden,true);assert.equal(f.events.at(-1)[0],'revoke');
});
test('blocked download leaves link and invalid responses are rejected',()=>{
 const f=fixture();f.options.doc.createElement=tag=>({tag,click(){throw Error('blocked');}});
 publishCsvDownload('code\r\n','destinations.csv',f.host,f.options);assert.equal(f.host.children[1].download,'destinations.csv');
 assert.throws(()=>publishCsvDownload(new Blob(['bad'],{type:'application/json'}),'bad.csv',f.host,f.options));
});
test('export includes nested parameters and associations and exact filtered IDs',async()=>{
 const calls=[];const db={query:async(sql,params)=>{calls.push([sql,params]);return {rows:[{id:'p_1',parameters:{stock_size:4,refresh_minutes:360},items:[{item_code:'potion',selection_weight:2}],events:[{event_code:'discount',context_code:'purchase'}]}]};}};
 const [header,row]=parseCsv(await exportPlacesCsv(db,'places',['p_1']));
 assert.equal(row[header.indexOf('id')],'p_1');assert.equal(JSON.parse(row[header.indexOf('parameters')]).refresh_minutes,360);
 assert.equal(JSON.parse(row[header.indexOf('items')])[0].item_code,'potion');assert.equal(JSON.parse(row[header.indexOf('events')])[0].event_code,'discount');
 assert.deepEqual(calls[0][1],[['p_1']]);assert.ok(calls[0][0].includes('i.place_id=p.id'));assert.ok(calls[0][0].includes('e.place_id=p.id'));
});
test('template owner keys, type schema, empty filter and invalid input',async()=>{
 const calls=[];const db={query:async(sql,params)=>{calls.push([sql,params]);return {rows:[]};}};
 await exportPlacesCsv(db,'place_templates',[]);assert.ok(calls[0][0].includes('i.template_code=p.code'));assert.deepEqual(calls[0][1],[[]]);
 const header=parseCsv(await exportPlacesCsv(db,'place_types'))[0];assert.ok(header.includes('parameter_schema'));assert.ok(!calls[1][0].includes('place_items'));
 await assert.rejects(exportPlacesCsv(db,'items'));await assert.rejects(exportPlacesCsv(db,'places',["bad'"]));
});
