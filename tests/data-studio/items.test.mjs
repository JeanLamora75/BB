import test from 'node:test';
import assert from 'node:assert/strict';
import {previewItem} from '../../src/data-studio/services/items.mjs';
const state={health:60,base_strength:4,reputation:10,treasury:1000,active:[{code:'injury',delta:-2,remaining:3}]};
const instance={code:'talisman_1',item_code:'talisman',resolution_code:'talisman_d6',initial_outcome_code:null,applied_delta:null,equipped:false};
const db={query:async(sql,params)=>{
 if(sql.includes('public.items'))return {rows:[{code:params[0],kind:params[0]==='potion'?'consumable':'equipment',resolution_code:params[0]+'_d6'}]};
 if(sql.includes('public.resolutions'))return {rows:[{code:params[0],method:'dice',dice_sides:6}]};
 if(sql.includes('public.outcome_effects'))return {rows:Array.from({length:6},(_,i)=>({outcome_code:'face_'+(i+1),effect_code:params[0]==='potion_d6'?'p_'+(i+1):'t_'+(i+1)})).filter(x=>x.effect_code!=='p_2'&&x.effect_code!=='t_3')};
 if(sql.includes('public.outcomes'))return {rows:Array.from({length:6},(_,i)=>({code:'face_'+(i+1),face:i+1,weight:null,sort_order:i}))};
 if(sql.includes('public.effects'))return {rows:params[0].map(code=>{const n=Number(code.slice(2));return {code,type:code.startsWith('t_')?'strength_delta':n===6?'health_restore':'health_delta',target:'character',value:code.startsWith('t_')?n-3:[-10,0,25,50,75,100][n-1],duration_matches:null};})};
 throw Error('unexpected SQL');
}};
test('six potion faces consume exactly one even without effect',async()=>{for(let i=1;i<=6;i++){const p=await previewItem(db,{itemCode:'potion',action:'consume',stock:2,state,forcedCode:'face_'+i});assert.equal(p.stockAfter,1);assert.equal(p.after.health,[50,60,85,100,100,100][i-1]);assert.equal(p.after.strength,2);}assert.equal(state.health,60);});
test('zero stock refused, incompatible action refused',async()=>{await assert.rejects(previewItem(db,{itemCode:'potion',action:'consume',stock:0,state}));await assert.rejects(previewItem(db,{itemCode:'talisman',action:'consume',stock:2,state}));});
test('six talisman faces and reversible modifier',async()=>{for(let i=1;i<=6;i++){const p=await previewItem(db,{itemCode:'talisman',action:'equip',state,instance,forcedCode:'face_'+i});assert.equal(p.after.effective_strength,2+i-3);assert.equal(p.instance.initial_outcome_code,'face_'+i);assert.equal(p.after.base_strength,4);}});
test('reequip retains snapshot without reroll and does not remove injury',async()=>{const p=await previewItem(db,{itemCode:'talisman',action:'equip',state,instance,forcedCode:'face_6'});const u=await previewItem(db,{itemCode:'talisman',action:'unequip',state,instance:p.instance});assert.equal(u.after.effective_strength,2);const r=await previewItem(db,{itemCode:'talisman',action:'equip',state,instance:u.instance,forcedCode:'face_1'},()=>{throw Error('must not reroll');});assert.equal(r.after.effective_strength,5);assert.equal(r.instance.initial_outcome_code,'face_6');assert.equal(r.after.active[0].remaining,3);const again=await previewItem(db,{itemCode:'talisman',action:'equip',state,instance:r.instance});assert.equal(again.after.effective_strength,5);});
