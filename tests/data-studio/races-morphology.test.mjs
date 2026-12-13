import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadSharedReferences,validateMorphology} from '../../scripts/shared-references.mjs';
import {createRaceStore} from '../../src/data-studio/services/races.mjs';
const expected=[[160,183,205,60,88,140,150,170,190,45,67,110],[180,210,240,100,155,230,165,190,220,80,120,180],[175,190,210,55,77,105,165,180,200,45,60,90],[115,140,160,65,95,140,105,130,150,50,75,110]];
test('48 approved initial values and immutable race ids',async()=>{
 const {races}=await loadSharedReferences();
 assert.deepEqual(races.races.map(r=>r.id),['human','orc','elf','dwarf']);
 assert.deepEqual(races.races.map(r=>['male','female'].flatMap(s=>['height_cm','weight_kg'].flatMap(m=>['min','mean','max'].map(k=>r.morphology[s][m][k])))),expected);
});
test('invalid morphology is rejected',async()=>{
 const m=(await loadSharedReferences()).races.races[0].morphology;
 for(const modify of [x=>delete x.male,x=>delete x.female.weight_kg.mean,x=>x.male.height_cm.min=0,x=>x.male.height_cm.min=1.5,x=>x.male.height_cm.min=999,x=>x.female.weight_kg.mean='67',x=>x.female.weight_kg.max=null,x=>x.male.height_cm.extra=3]){
 const copy=structuredClone(m);modify(copy);assert.throws(()=>validateMorphology(copy));}
});
test('atomic persistence, stale revision, invalid input and unrelated catalogues',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'bb-races-'));
 try{
 await cp(new URL('../../data/references/',import.meta.url),join(dir,'data','references'),{recursive:true});
 const base=pathToFileURL(dir+sep),store=createRaceStore(base),initial=await store.list();
 const file=new URL('data/references/races.json',base),before=await readFile(file);
 const m=structuredClone(initial.races[0].morphology);m.male.height_cm.mean=184;
 const invalid=structuredClone(m);invalid.male.height_cm.min=0;
 await assert.rejects(store.change('human',{morphology:invalid,revision:initial.revision}),{status:400});
 assert.deepEqual(await readFile(file),before);
 await assert.rejects(store.change('unknown',{morphology:m,revision:initial.revision}),{status:404});
 const result=await store.change('human',{morphology:m,revision:initial.revision});
 assert.notEqual(result.revision,initial.revision);
 assert.deepEqual(await createRaceStore(base).list(),result);
 assert.deepEqual(result.races.slice(1),initial.races.slice(1));
 await assert.rejects(store.change('human',{morphology:m,revision:initial.revision}),{status:409});
 for(const name of ['positions','skills','player_profiles','injuries'])assert.deepEqual(await readFile(new URL('data/references/'+name+'.json',base)),await readFile(new URL('../../data/references/'+name+'.json',import.meta.url)));
 }finally{await rm(dir,{recursive:true,force:true});}
});
