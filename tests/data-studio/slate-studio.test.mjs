import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const base=new URL('../../admin/data-studio/',import.meta.url);
const read=name=>readFileSync(new URL(name,base),'utf8');

test('Slate shell is loaded after original app and styles',()=>{
 const html=read('index.html');
 assert.match(html,/<script type="module" src="\/app\.mjs"><\/script><script type="module" src="\/slate-studio\.mjs"><\/script>/);
 assert.match(html,/<link rel="stylesheet" href="\/style\.css"><link rel="stylesheet" href="\/slate-studio\.css">/);
 for(const id of ['nav','title','status','referenceArea','laboratory','localization','editor','form','csvPanel']){
  assert.match(html,new RegExp('id="'+id+'"'));
 }
});
test('theme supports Slate and Foundry tokens and accessible keyboard focus',()=>{
 const css=read('slate-studio.css');
 for(const token of ['#F4F6F9','#253247','#2862A4','#191D23','#14191F','#D0AC70'])assert.ok(css.includes(token));
 assert.match(css,/focus-visible/);
 assert.match(css,/prefers-reduced-motion/);
});
test('shell only enhances DOM and preserves original application handlers',()=>{
 const js=read('slate-studio.mjs');
 assert.match(js,/localStorage/);
 assert.match(js,/MutationObserver/);
 assert.match(js,/aria-expanded/);
 assert.match(js,/aria-pressed/);
 assert.doesNotMatch(js,/fetch\(|\/api\/|\.onclick\s*=\s*.*choose/);
});
