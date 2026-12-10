import test from 'node:test';
import assert from 'node:assert/strict';
import {previewItem} from '../../src/data-studio/services/items.mjs';
import {initialState} from '../../src/data-studio/services/simulation.mjs';
const state=initialState(),instance={code:'talisman_1',item_code:'talisman',resolution_code:'talisman_d6',initial_outcome_code:null,equipped:false};
const db={query:async(sql,params)=>{
 if(sql.includes('public.items'))return {rows:[{code:params[0],kind:params[0]==='potion'?'consumable':'equipment',resolution_code:params[0]+'_d6'}]};
 if(sql.includes('public.resolutions'))return {rows:[{code:params[0],method:'dice',dice_sides:6}]};
 if(sql.includes('public.outcome_effects'))return {rows:Array.from({length:6},(_,i)=>({outcome_code:'face_'+(i+1),effect_code:params[0]==='potion_d6'?'p_'+(i+1):'t_'+(i+1)})).filter(x=>x.effect_code!=='p_2'&&x.effect_code!=='t_3')};
 if(sql.includes('public.outcomes'))return {rows:Array.from({length:6},(_,i)=>({code:'face_'+(i+1),face:i+1,weight:null,sort_order:i}))};
 if(sql.includes('public.effects'))return {rows:params[0].map(code=>{const n=Number(code.slice(2)),t=code.startsWith('t_');return {code,type:'stat_delta',target:'character',metric:t?'st':'fatigue',reference_code:null,value:t?n-3:[5,0,-10,-20,-30,-50][n-1],modality:t?'equipment':'instant',duration:null,duration_condition_code:null};})};
 throw Error('unexpected SQL');
}};
test('six potion faces consume one even without effect',async()=>{for(let i=1;i<=6;i++){const p=await previewItem(db,{itemCode:'potion',action:'consume',stock:2,state,forcedCode:'face_'+i});assert.equal(p.stockAfter,1);assert.equal(p.after.fatigue,[55,50,40,30,20,0][i-1]);}assert.equal(state.fatigue,50);});
test('zero stock refused',async()=>assert.rejects(previewItem(db,{itemCode:'potion',action:'consume',stock:0,state})));
test('six talisman faces and reversible modifier',async()=>{for(let i=1;i<=6;i++){const p=await previewItem(db,{itemCode:'talisman',action:'equip',state,instance,forcedCode:'face_'+i});assert.equal(p.after.effective.st,4+i-3);assert.equal(p.after.st,4);assert.equal(p.instance.initial_outcome_code,'face_'+i);}});
test('reequip retains initial outcome',async()=>{const p=await previewItem(db,{itemCode:'talisman',action:'equip',state,instance,forcedCode:'face_6'});const u=await previewItem(db,{itemCode:'talisman',action:'unequip',state:p.after,instance:p.instance});assert.equal(u.after.effective.st,4);const r=await previewItem(db,{itemCode:'talisman',action:'equip',state:u.after,instance:u.instance,forcedCode:'face_1'},()=>{throw Error('must not reroll');});assert.equal(r.after.effective.st,7);assert.equal(r.instance.initial_outcome_code,'face_6');});
