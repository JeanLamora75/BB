import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultClubConfig,validateClubConfig,validCompositions,drawClubComposition,readClubConfig,writeClubConfig} from '../server/club/config.mjs';

test('CLUB02 AC03: exactly 52 valid vectors, uniformly indexable per race',()=>{
 const config=defaultClubConfig();
 for(const [race,count] of Object.entries({human:32,elf:8,dwarf:4,orc:8})){
  const vectors=validCompositions(config.races[race],config.size);
  assert.equal(vectors.length,count);
  assert.equal(new Set(vectors.map(v=>JSON.stringify(v))).size,count);
  for(let i=0;i<count;i++){
   const vector=drawClubComposition(config,race,n=>{assert.equal(n,count);return i;});
   assert.deepEqual(vector,vectors[i]);assert.equal(Object.values(vector).reduce((a,b)=>a+b),16);
   for(const [p,n] of Object.entries(vector))assert.ok(n>=1&&n<=config.races[race][p].max);
  }
 }
});
test('CLUB04 AC06: resource parameter changes are valid, defaults unmodified',()=>{
 const config=defaultClubConfig();config.resources.treasury=127500;config.races.human.blitzer.min=2;
 const result=validateClubConfig(config);assert.equal(result.resources.treasury,127500);assert.equal(defaultClubConfig().resources.treasury,100000);
 config.resources.treasury=1;assert.equal(result.resources.treasury,127500);
});
for(const [name,mutate] of Object.entries({negative:c=>c.resources.treasury=-1,decimal:c=>c.resources.treasury=1.5,undefinedResource:c=>c.resources.fanFactor=0,prohibited:c=>c.races.orc['black-orc']={min:1,max:4},cap:c=>c.races.human.thrower.max=3,zero:c=>c.races.elf.catcher.min=0,impossible:c=>c.races.dwarf.blocker.max=1,sex:c=>c.malePercent=99,paid:c=>c.creationCost=1,city:c=>c.destinationTypes=['city'],race:c=>delete c.races.elf,total:c=>c.size=17,unknown:c=>c.extra=true}))test('AC06 rejects '+name,()=>{const c=defaultClubConfig();mutate(c);assert.throws(()=>validateClubConfig(c),{status:400});});
test('AC06 writes only validated config and read never falls back to seed',async()=>{
 let stored=defaultClubConfig(),writes=0;const db={query:async(sql,params)=>{if(sql.startsWith('UPDATE')){writes++;stored=JSON.parse(params[0]);}return{rows:[{parameters:stored,modified_at:'2026-12-17'}]};}};
 const c=defaultClubConfig();c.resources.treasury=222000;await writeClubConfig(db,c);assert.equal((await readClubConfig(db)).parameters.resources.treasury,222000);
 c.resources.treasury=-1;await assert.rejects(writeClubConfig(db,c),{status:400});assert.equal(writes,1);
 await assert.rejects(readClubConfig({query:async()=>({rows:[]})}),/indisponible/);
});
