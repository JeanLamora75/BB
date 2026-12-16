import test from 'node:test';
import assert from 'node:assert/strict';
import {storedMode,transition,incomplete} from '../admin/data-studio/editors/portrait-modes.mjs';
const config={historical:{id:'exact',revision:7}},path='assets/portraits/example.png';
const make=m=>({portrait_config:['procedural','ambiguous'].includes(m)?structuredClone(config):null,portrait_path:['custom','ambiguous'].includes(m)?path:null,first_name:'Retained',xp:17});
for(const m of ['none','procedural','custom','ambiguous'])test('identify '+m,()=>assert.equal(storedMode(make(m)),m));
const cases=[['none','procedural'],['none','custom'],['procedural','none'],['procedural','custom'],['custom','procedural'],['custom','none'],['ambiguous','procedural'],['ambiguous','custom'],['ambiguous','none']];
for(const [i,[from,to]] of cases.entries())test('TR06-'+String(i+1).padStart(2,'0'),()=>{
 const d=make(from),before=structuredClone(d),p=transition(d,from,to);assert.deepEqual(d,before);
 assert.equal(p.confirm,from!=='none');const after={...d,...p.fields};assert.equal(after.first_name,'Retained');assert.equal(after.xp,17);
 assert.deepEqual(after.portrait_config,to==='procedural'?before.portrait_config:null);assert.equal(after.portrait_path,to==='custom'?before.portrait_path:null);
 assert.equal(incomplete(after,to),to!=='none'&&storedMode(after)==='none');
 assert.deepEqual(d,before,'cancel discards plan without mutation');
});
for(const m of ['none','procedural','custom'])test('no repeat '+m,()=>assert.equal(transition(make(m),m,m),null));
test('no new ambiguous mode',()=>assert.throws(()=>transition(make('none'),'none','ambiguous')));
test('incomplete choice persists locally across transitions without fabricated source',()=>{const d=make('none');const p=transition(d,'none','procedural');assert.equal(incomplete({...d,...p.fields},'procedural'),true);assert.equal(transition({...d,...p.fields},'procedural','custom').confirm,false);});
