export async function attachEventEditor({fields,panel,api,active,status}){
 const get=k=>fields.querySelector('[name="'+k+'"]');
 const q=k=>panel.querySelector('[data-'+k+']');
 let state,notification=null,lastOccurrence=null,busy=false,revision=0;
 const reset=()=>{revision++;state={health:100,base_strength:4,reputation:10,treasury:1000,active:[]};notification=null;lastOccurrence=null;q('result').textContent='Santé 100 · Force 4 · Réputation 10 · Trésorerie 1000';q('notification').textContent='Aucune notification';q('read').disabled=true;};
 const refresh=async()=>{const n=++revision;const id=get('resolution_code').value;q('forced').replaceChildren(new Option('Aléatoire',''));if(!id)return;try{const p=await api('/api/mechanics/resolutions/'+id);if(active()&&n===revision)for(const o of p.outcomes)q('forced').add(new Option(o.face!=null?'Face '+o.face:o.weight!=null?'Résultat pondéré '+(p.outcomes.indexOf(o)+1):'Résultat unique',o.code));}catch(e){if(active())status(e.message,true);}};
 get('resolution_code').addEventListener('change',refresh);
 q('reset').onclick=()=>{if(!busy)reset();};
 q('read').onclick=()=>{if(notification&&!busy){notification={...notification,read:true};q('notification').textContent=notification.message_key+' — lue (aucun effet réappliqué)';q('read').disabled=true;}};
 q('run').onclick=async()=>{
  if(busy)return;busy=true;q('run').disabled=true;
  const n=++revision;
  try{
   const event={code:get('code').value||'preview',trigger_code:get('trigger_code').value,condition_code:get('condition_code').value||null,resolution_code:get('resolution_code').value,probability:Number(get('probability').value),cooldown_days:Number(get('cooldown_days').value),name_key:get('name_key').value};
   if(get('probability').value===''||get('cooldown_days').value==='')throw Error('Compléter probabilité et carence');
   const context={trigger:q('trigger').value,date:q('date').value,lastOccurrence,...Object.fromEntries(['active','tavern_accessible','in_match','severely_injured'].map(k=>[k,q(k).checked]))};
   const p=await api('/api/mechanics/events/preview','POST',{event,context,state,forceOccurrence:q('force').checked,forcedCode:q('forced').value||null});
   if(!active()||n!==revision)return;
   state=p.after;
   const reasons={trigger:'Déclencheur différent',condition:'Condition non satisfaite',cooldown:'Carence ou occurrence quotidienne déjà traitée',probability:'Tirage de probabilité négatif',occurred:'Événement survenu'};
   q('result').textContent=reasons[p.reason]+' · Santé '+p.before.health+' → '+p.after.health+' · Force '+p.before.strength+' → '+p.after.strength+' · Réputation '+p.after.reputation+' · Trésorerie '+p.after.treasury+(p.outcome?' · Résultat '+p.outcome.code:'')+(p.trace.length?' · '+p.trace.map(x=>x.code+': '+x.before+' → '+x.after).join(' ; '):'');
   if(p.occurred){lastOccurrence=p.lastOccurrence;notification=p.notification;q('notification').textContent=notification.message_key+' — non lue';q('read').disabled=false;}
  }catch(e){if(active())status(e.message,true);}finally{busy=false;if(active())q('run').disabled=false;}
 };
 q('date').value='2026-01-01';q('run').disabled=false;panel.hidden=false;reset();await refresh();
}
