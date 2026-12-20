import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,applyEffects,advance,snapshot,simulateResolution} from '../../src/data-studio/services/simulation.mjs';
import {previewEvent,hasActiveTrainingBonus} from '../../src/data-studio/services/events.mjs';
const now=Date.parse('2026-01-01T12:00:00Z');
const effect=(code,fields)=>({code,type:'stat_delta',target:'character',metric:'st',reference_code:null,value:1,modality:'matches',duration:1,duration_condition_code:null,...fields});
const medical=effect('medical',{type:'medical_unavailability',metric:null,value:null,modality:'hours',duration:2});
const cost=effect('cost',{target:'team',metric:'treasury',value:-1000,modality:'instant',duration:null});
const fatigue=effect('fatigue',{metric:'fatigue',value:15,modality:'instant',duration:null});
const bonus=effect('bonus',{});
test('training bonuses cannot stack across characteristics',()=>{
 const state=applyEffects(initialState(),[bonus],{origin:'training',now}).after;
 assert.equal(hasActiveTrainingBonus(state),true);
 assert.throws(()=>applyEffects(state,[effect('ag_bonus',{metric:'ag'})],{origin:'training',now}),/Bonus/);
 assert.equal(hasActiveTrainingBonus(advance(state,'matches',{},now).after),false);
});
test('medical availability expires at the UTC boundary, without removing injuries',()=>{
 const state=applyEffects(initialState(),[medical],{now}).after;
 assert.equal(state.active[0].expires_at,'2026-01-01T14:00:00.000Z');
 assert.equal(snapshot(state,now+7199999).medically_unavailable,true);
 const expired=advance(state,'hours',{},now+7200000);
 assert.equal(expired.after.medically_unavailable,false);
 assert.deepEqual(expired.after.injuries,state.injuries);
 assert.equal(advance(expired.after,'hours',{},now+7200000).trace.length,0);
});
test('systematic costs reject insufficient funds and fatigue remains bounded',()=>{
 assert.throws(()=>applyEffects({...initialState(),treasury:999},[cost],{now}));
 assert.equal(applyEffects(initialState(),[cost],{now}).after.treasury,0);
 assert.equal(applyEffects({...initialState(),fatigue:95},[fatigue],{now}).after.fatigue,100);
});
const root={resolution:{code:'root',method:'fixed',dice_sides:null},outcomes:[{code:'root_outcome',face:null,weight:null,effects:[],next_resolution_code:'child'}]};
function database({cycle=false}={}){
 return {async query(sql,args){
  if(sql.includes('FROM public.triggers'))return {rows:[{code:'training',type:'training'}]};
  if(sql.includes('FROM public.resolutions'))return {rows:[{code:args[0],method:'fixed',dice_sides:null}]};
  if(sql.includes('FROM public.outcomes WHERE'))return {rows:args[0]==='root'?root.outcomes:[{code:'child_outcome',face:null,weight:null,sort_order:0,next_resolution_code:cycle?'root':null}]};
  if(sql.includes('FROM public.outcome_effects'))return {rows:[]};
  if(sql.includes('FROM public.event_effects'))return {rows:[{phase:'start',effect_code:'cost'},{phase:'end',effect_code:'fatigue'}]};
  if(sql.includes('FROM public.effects'))return {rows:[cost,fatigue,bonus,medical].filter(e=>args[0].includes(e.code))};
  throw Error('Unexpected query: '+sql);
 }};
}
test('cascade follows the secondary resolution and rejects cycles',async()=>{
 const result=await simulateResolution(database(),{...root,state:initialState()},{now});
 assert.deepEqual(result.cascade.map(x=>x.resolution_code),['root','child']);
 await assert.rejects(simulateResolution(database({cycle:true}),{...root,state:initialState()},{now}),/Cascade/);
});
const input=()=>({event:{code:'training_event',trigger_code:'training',condition_code:null,resolution_code:'root',probability:1,cooldown_days:0,name_key:'training_event'},context:{trigger:'training',date:'2026-01-01',active:true,tavern_accessible:true,in_match:false,available:true},state:initialState(),forceOccurrence:true});
test('event applies start and end effects in order, even without outcome effects',async()=>{
 const result=await previewEvent(database(),input());
 assert.equal(result.occurred,true);
 assert.equal(result.after.treasury,0);
 assert.equal(result.after.fatigue,65);
 assert.deepEqual(result.trace.map(x=>x.phase),['start','end']);
});
test('non-occurring event leaves state unchanged',async()=>{
 const request=input();request.forceOccurrence=false;request.event.probability=0;
 const result=await previewEvent(database(),request,()=>0.5);
 assert.equal(result.occurred,false);
 assert.deepEqual(result.after,result.before);
});

test('training preflight refuses insufficient treasury or excess fatigue without drawing or changing state',async()=>{
 for(const [treasury,fatigue,reason] of [[999,50,'insufficient_treasury'],[1000,86,'fatigue_limit']]){
  const request=input();Object.assign(request.state,{treasury,fatigue});request.forceOccurrence=false;
  const original=structuredClone(request.state);
  const result=await previewEvent(database(),request,()=>{throw Error('Unexpected random draw');},{now});
  assert.equal(result.occurred,false);assert.equal(result.reason,reason);
  assert.deepEqual(result.after,result.before);assert.deepEqual(request.state,original);
  assert.deepEqual(result.trace,[]);assert.equal(result.notification,null);assert.equal(result.cascade,undefined);
 }
});
test('training accepts exact configured treasury and fatigue boundaries',async()=>{
 const request=input();Object.assign(request.state,{treasury:1000,fatigue:85});
 const result=await previewEvent(database(),request,()=>0,{now});
 assert.equal(result.occurred,true);assert.equal(result.after.treasury,0);assert.equal(result.after.fatigue,100);
});
test('successive training attempts preserve resources on refusal',async()=>{
 const request=input();const first=await previewEvent(database(),request,()=>0,{now});
 const second=await previewEvent(database(),{...request,state:first.after},()=>{throw Error('Unexpected draw');},{now});
 assert.equal(second.reason,'insufficient_treasury');assert.deepEqual(second.before,second.after);
 assert.equal(second.after.fatigue,65);
});
