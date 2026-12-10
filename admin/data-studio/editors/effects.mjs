const labels={health:'Santé',strength:'Force',reputation:'Réputation',treasury:'Trésorerie'};
const types={health_delta:'health',health_restore:'health',strength_delta:'strength',reputation_delta:'reputation',treasury_delta:'treasury'};
const defaults={health:60,strength:4,reputation:10,treasury:1000};
export function attachEffectEditor({form,fields,panel,api,status}){
 const get=name=>fields.querySelector('[name="'+name+'"]');
 const type=get('type'),target=get('target'),value=get('value'),duration=get('duration_matches'),code=get('code');
 const state=panel.querySelector('[name="preview_state"]'),title=panel.querySelector('[data-state-label]'),result=panel.querySelector('[data-result]'),test=panel.querySelector('[data-test]');let revision=0;
 function refresh(reset=false){
  revision++;result.textContent='';
  const t=type.value,key=types[t];
  if(!key){panel.hidden=true;return;}
  panel.hidden=false;target.value=t==='treasury_delta'?'team':'character';target.disabled=true;
  duration.disabled=t!=='strength_delta';if(duration.disabled)duration.value='';
  value.disabled=t==='health_restore';if(value.disabled)value.value='100';
  title.textContent=labels[key]+' initiale / initial';state.min=key==='health'||key==='treasury'?'0':'-2147483647';state.max=key==='health'?'100':'2147483647';
  if(reset)state.value=defaults[key];
 }
 type.addEventListener('change',()=>refresh(true));
 for(const field of [value,duration,state,code])field.addEventListener('input',()=>{revision++;result.textContent='';});
 test.onclick=async()=>{
  const n=++revision;result.textContent='';
  try{
   if(value.value===''||state.value==='')throw Error('Compléter la valeur et l’état fictif.');
   const input={code:code.value||'preview',type:type.value,target:target.value,value:Number(value.value),duration_matches:duration.value===''?null:Number(duration.value)};
   const key=types[type.value];const p=await api('/api/mechanics/effects/preview','POST',{effect:input,state:{[key]:Number(state.value)}});
   if(n!==revision||panel.hidden||form.closest('section').hidden)return;
   result.textContent=labels[p.key]+' : '+p.before+' → '+p.after+' (variation '+(p.delta>0?'+':'')+p.delta+')'+(p.temporary?' · '+p.duration_matches+' match(s) de durée':'')+'. Aucun enregistrement modifié.';
  }catch(e){if(n===revision&&!panel.hidden)status(e.message,true);}
 };
 refresh(true);
}
