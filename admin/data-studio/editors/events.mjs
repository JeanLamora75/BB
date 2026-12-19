export async function attachEventEditor({fields,panel,api,active,status,record,labelFor,allowedRow}){
 const get=k=>fields.querySelector('[name="'+k+'"]');
 const q=k=>panel.querySelector('[data-'+k+']');
 const effects=await api('/api/references/effects');if(!active())return null;
 const links=(record.systematic_effects??[]).map(x=>({...x}));
 const section=document.createElement('section');section.className='sp-editor-section';section.dataset.systematicEffects='';
 function renderLinks(){section.replaceChildren();const h=document.createElement('h3');h.textContent='Effets systématiques';section.append(h);
 for(const phase of ['start','end']){const title=document.createElement('h4');title.textContent=phase==='start'?'Démarrage':'Fin';section.append(title);
 const rows=links.filter(x=>x.phase===phase);
 for(const [i,row] of rows.entries()){const line=document.createElement('div');line.textContent=labelFor('effects',effects.find(e=>e.code===row.effect_code)??{code:row.effect_code});
 for(const [label,step] of [['↑',-1],['↓',1],['Retirer',0]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=step!==0&&!rows[i+step];b.onclick=()=>{const a=links.indexOf(row);if(!step)links.splice(a,1);else{const j=links.indexOf(rows[i+step]);[links[a],links[j]]=[links[j],links[a]];}renderLinks();};line.append(b);}section.append(line);}
 const select=document.createElement('select');select.add(new Option('— Ajouter un effet —',''));for(const e of effects.filter(e=>!e.archived&&e.modality==='instant'&&allowedRow(e)&&!rows.some(x=>x.effect_code===e.code)))select.add(new Option(labelFor('effects',e),e.code));select.onchange=()=>{if(select.value){links.push({phase,effect_code:select.value});renderLinks();}};section.append(select);}
 }
 fields.querySelector('[data-systematic-effects]')?.remove();fields.append(section);renderLinks();
 let state,notification=null,lastOccurrence=null,busy=false,revision=0;
 const reset=()=>{revision++;state={ma:4,st:4,ag:2,av:9,popularity:10,fatigue:50,morale:70,coach_popularity:10,treasury:1000,injuries:[],skills:[],inventory:{},active:[]};notification=null;lastOccurrence=null;q('result').textContent='ST 4 · Fatigue 50 · Moral 70 · Popularité 10';q('notification').textContent='Aucune notification';q('read').disabled=true;};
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
   const context={trigger:q('trigger').value,date:q('date').value,lastOccurrence,...Object.fromEntries(['active','tavern_accessible','in_match','available'].map(k=>[k,q(k).checked]))};
   const p=await api('/api/mechanics/events/preview','POST',{event,context,state,systematic_effects:links,forceOccurrence:q('force').checked,forcedCode:q('forced').value||null});
   if(!active()||n!==revision)return;
   state=p.after;
   const reasons={medical_unavailability:'Indisponibilité médicale active',active_training_bonus:'Bonus d’entraînement déjà actif',trigger:'Déclencheur différent',condition:'Condition non satisfaite',cooldown:'Carence ou occurrence quotidienne déjà traitée',probability:'Tirage de probabilité négatif',occurred:'Événement survenu'};
   q('result').textContent=reasons[p.reason]+' · Fatigue '+p.before.effective.fatigue+' → '+p.after.effective.fatigue+' · ST '+p.before.strength+' → '+p.after.strength+' · Moral '+p.after.effective.morale+' · Popularité '+p.after.effective.popularity+' · Blessures '+(p.after.injuries.join(', ')||'aucune')+(p.outcome?' · Résultat '+p.outcome.code:'')+(p.trace.length?' · '+p.trace.map(x=>x.code+': '+x.before+' → '+x.after).join(' ; '):'');
   if(p.occurred){lastOccurrence=p.lastOccurrence;notification=p.notification;q('notification').textContent=notification.message_key+' — non lue';q('read').disabled=false;}
  }catch(e){if(active())status(e.message,true);}finally{busy=false;if(active())q('run').disabled=false;}
 };
 q('date').value='2026-01-01';q('run').disabled=false;panel.hidden=false;reset();await refresh();return ()=>links.map(x=>({...x}));
}
