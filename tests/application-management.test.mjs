import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Minimal DOM contract double: no claim of browser layout or accessibility qualification.
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.events={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(name,value){this.attributes[name]=value;}
  addEventListener(name,fn){this.events[name]=fn;}
  get text(){return [this.textContent,...this.children.map(c=>c.text)].filter(Boolean).join(' ');}
  find(tag){return [ ...(this.tag===tag?[this]:[]), ...this.children.flatMap(c=>c.find(tag)) ];}
}
globalThis.document={createElement:tag=>new Node(tag)};
async function load(name){
  const source=await readFile(new URL('../app/'+name+'/'+name+'.mjs',import.meta.url),'utf8');
  const code=source.replace('/static/roughby-module-ui.mjs',new URL('../app/shared/module-ui.mjs',import.meta.url).href);
  return import('data:text/javascript,'+encodeURIComponent(code));
}
test('APP06 : composition, liste et fiche joueur basculent sans faux effectif',async()=>{
  const root=new Node('main'),signal=new AbortController().signal;
  const module=await load('team'); module.mount({root,signal});
  const buttons=root.find('button');
  assert.equal(buttons.length,3); assert.equal(buttons[0].attributes['aria-pressed'],'true');
  assert.match(root.text,/Composition indisponible/);
  buttons[1].events.click();
  assert.equal(buttons[1].attributes['aria-pressed'],'true');
  assert.equal(buttons[0].attributes['aria-pressed'],'false');
  assert.equal(root.find('table').length,1); assert.match(root.text,/Effectif indisponible/);
  buttons[2].events.click(); assert.match(root.text,/Aucune fiche ne peut être ouverte/);
  assert.equal(root.find('table').length,0); module.unmount();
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
