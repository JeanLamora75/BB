import test from 'node:test';
import assert from 'node:assert/strict';
import {newPlaceCode,attachPlaces} from '../../admin/data-studio/editors/places.mjs';
import {placeTypes,pitchModifiers,contextsByFamily} from '../../src/data-studio/services/places-core.mjs';
class El{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.hidden=false;this.value='';this.textContent='';this.open=false;this.classList={add:()=>{}};}
 append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
 prepend(...nodes){for(const node of nodes.reverse()){node.parentElement=this;this.children.unshift(node);}}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 add(node){this.append(node);}
 get options(){return this.children;}
 setAttribute(k,v){this.attributes[k]=v;}
 dispatchEvent(event){this['on'+event.type]?.(event);}
 removeAttribute(k){delete this.attributes[k];}
 addEventListener(){}
 showModal(){this.open=true;}
 close(){this.open=false;}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
 all(){return this.children.flatMap(x=>[x,...x.all()]);}
 querySelector(sel){return this.all().find(x=>sel.startsWith('.')?x.className===sel.slice(1):sel==='[data-place-message]'?Object.hasOwn(x.dataset,'placeMessage'):sel==='[data-place-list-message]'?Object.hasOwn(x.dataset,'placeListMessage'):false)??null;}
}
function setup(t,{fail=false}={}){
 const previous={document:globalThis.document,Option:globalThis.Option};
 globalThis.document={createElement:tag=>new El(tag)};
 globalThis.Option=function(label,value){const n=new El('option');n.textContent=label;n.value=value;return n;};
 const catalog={types:[t],templates:[],places:[],items:[],events:[],destinations:[{id:'BB-D0001',name_key:'destinations.bb_d0001.name',american_name:'Seattle',territory_id:'WA'}],pitchModifiers,contextsByFamily};
 const dictionary={config:{defaultLanguage:'en',languages:[{code:'en',label:'English'},{code:'fr',label:'Français'}]},rows:[]};
 const panel=new El('section'),errors=[];let broken=fail;
 const editor=attachPlaces({panel,api:async p=>{if(p.includes('/api/image-files/'))return [];if(p.includes('localization')){if(broken)throw Error('offline');return dictionary;}return catalog;},contentLanguage:{language:'fr',label:k=>k},status:(m,e)=>{if(e)errors.push(m);},openTranslations:()=>{}});
 return {panel,editor,errors,recover:()=>{broken=false;},click:async()=>{const b=panel.all().find(x=>x.tagName==='BUTTON'&&x.textContent==='place_ui.new');assert.ok(b);await b.onclick();},restore:()=>{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}};
}
test('generates a valid code without requiring randomUUID',()=>{
 assert.equal(newPlaceCode('places',{randomUUID:()=> 'aaaabbbb-cccc-4ddd-8eee-ffff00001111'}),'place_aaaabbbbcccc4ddd8eeeffff00001111');
 assert.equal(newPlaceCode('place_templates',{getRandomValues:a=>a.fill(15)}),'tpl_'+'0f'.repeat(16));
 assert.equal(newPlaceCode('places',{}),'');
 assert.equal(newPlaceCode('places',{randomUUID:()=>{throw Error('unsupported');},getRandomValues:a=>a.fill(1)}),'place_'+'01'.repeat(16));
});
test('click Nouveau opens the form for each of the five types and both lists',async()=>{
 for(const t of placeTypes)for(const kind of ['places','place_templates']){
  const f=setup(t);try{await f.editor.open(kind);await f.click();assert.equal(f.errors.length,0);assert.ok(f.panel.all().some(x=>x.tagName==='DIALOG'&&x.open));}finally{f.restore();}
 }
});
test('localization failure is visible on the list and the button can be retried',async()=>{
 const f=setup(placeTypes[0],{fail:true});try{
  await f.editor.open('places');await f.click();
  const notice=f.panel.querySelector('[data-place-list-message]');assert.equal(notice.hidden,false);assert.equal(notice.textContent,'offline');
  f.recover();await f.click();assert.ok(f.panel.all().some(x=>x.tagName==='DIALOG'&&x.open));
 }finally{f.restore();}
});
