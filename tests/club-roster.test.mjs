import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {defaultClubConfig} from '../server/club/config.mjs';
import {prepareClubRoster} from '../server/club/roster.mjs';

const player=(race,position)=>({id:randomUUID(),race_id:race,position_id:position,gender:'male',portrait_config:null,portrait_path:null});
for(const race of ['human','elf','dwarf','orc'])test('CLUB05 preparation delegates monoposition batches: '+race,async()=>{
 const config=defaultClubConfig(),calls=[];const snapshot={revision:'test-reference'};
 const draft=await prepareClubRoster(config,race,{choose:n=>n-1,loadSnapshot:async(db,id)=>{assert.equal(id,race);return snapshot;},generateBatch:async(ref,input,options)=>{
  assert.equal(ref,snapshot);assert.equal(input.malePercent,100);assert.equal((await options.portrait()).config,null);calls.push(input);return{players:Array.from({length:input.quantity},()=>player(input.race,input.position))};
 }});
 assert.equal(draft.players.length,16);assert.equal(calls.length,Object.keys(config.races[race]).length);assert.equal(draft.referenceRevision,snapshot.revision);
 config.resources.treasury=0;assert.equal(draft.config.resources.treasury,100000);
 for(const [pos,count] of Object.entries(draft.composition))assert.equal(draft.players.filter(p=>p.position_id===pos).length,count);
});
test('CLUB05 preparation rejects incomplete batch',async()=>{
 await assert.rejects(prepareClubRoster(defaultClubConfig(),'human',{choose:()=>0,loadSnapshot:async()=>({revision:'x'}),generateBatch:async()=>({players:[]})}),/Invalid club player draft/);
});
test('CLUB05 preparation rejects duplicate identities',async()=>{
 await assert.rejects(prepareClubRoster(defaultClubConfig(),'human',{choose:()=>0,loadSnapshot:async()=>({revision:'x'}),generateBatch:async(ref,input)=>({players:Array.from({length:input.quantity},()=>({...player(input.race,input.position),id:'duplicate'}))})}),/duplicate/);
});
