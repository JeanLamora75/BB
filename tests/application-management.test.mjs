import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Minimal DOM contract double: no claim of browser layout or accessibility qualification.
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.events={};this.value='';this.dataset={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(name,value){this.attributes[name]=value;}
  addEventListener(name,fn){this.events[name]=fn;}
  get text(){return [this.textContent,...this.children.map(c=>c.text)].filter(Boolean).join(' ');}
  find(tag){return [ ...(this.tag===tag?[this]:[]), ...this.children.flatMap(c=>c.find(tag)) ];}
}
globalThis.document={createElement:tag=>new Node(tag),documentElement:{lang:'fr'}};
async function load(name){
  const source=await readFile(new URL('../app/'+name+'/'+name+'.mjs',import.meta.url),'utf8');
  const code=source.replace('/static/roughby-module-ui.mjs',new URL('../app/shared/module-ui.mjs',import.meta.url).href).replace('/static/roughby-training-request.mjs',new URL('../app/team/training-request.mjs',import.meta.url).href).replace('/static/roughby-training-result.mjs',new URL('../app/team/training-result.mjs',import.meta.url).href);
  return import('data:text/javascript,'+encodeURIComponent(code));
}
test('APP06 : effectif indisponible sans faux joueurs et navigation composition',async()=>{
  const root=new Node('main'),signal=new AbortController().signal,routes=[];
  const module=await load('team');
  module.mount({root,signal,navigate:path=>routes.push(path),request:async()=>({ok:false})});
  await Promise.resolve();await Promise.resolve();
  const buttons=root.find('nav')[0].find('button');
  assert.equal(buttons.length,5);
  assert.equal(buttons[0].attributes['aria-current'],'page');
  assert.equal(root.find('table').length,1);
  assert.match(root.text,/Effectif indisponible/);
  assert.match(root.text,/Impossible de charger les joueurs/);
  assert.equal(root.find('tbody')[0].find('tr').length,0);
  buttons[1].events.click();
  assert.deepEqual(routes,['/game/composition']);
  module.unmount();
});
for(const [name,title] of [['staff','Personnel'],['finances','Finances'],['facilities','Infrastructures']]){
  test('APP06 : '+title+' explicite les données indisponibles',async()=>{
    const root=new Node('main');
    const module=await load(name); module.mount({root});
    assert.equal(root.find('h1')[0].text,title);
    assert.ok(root.find('dd').length>0);
    assert.ok(root.find('dd').every(node=>node.text==='Non disponible'));
    assert.equal(root.find('button').length,0); module.unmount();
  });
}
