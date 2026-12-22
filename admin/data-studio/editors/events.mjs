import {createEventSimulationModal} from '/editors/event-simulation-modal.mjs';
import {attachIllustrationGallery} from '/editors/event-illustrations.mjs';
export async function attachEventEditor({translate=k=>k,fields,panel,api,active,status,record,labelFor,allowedRow,simulationOnly=false,configurationOnly=false}){
 const get=k=>simulationOnly?{value:record[k]??'',addEventListener(){}}:fields.querySelector('[name="'+k+'"]');
 const q=k=>panel.querySelector('[data-'+k+']');
 const [effects,triggers,resolutions]=await Promise.all([api('/api/references/effects'),api('/api/references/triggers'),configurationOnly?Promise.resolve([]):api('/api/references/resolutions')]);if(!active())return null;
 const links=(record.systematic_effects??[]).map(x=>({...x}));
 if(!simulationOnly){
 const mode=get('presentation_mode');
 if(mode){
  const immersive=document.createElement('details');immersive.className='sp-editor-section';immersive.dataset.immersiveConfiguration='';Object.assign(immersive.style,{gridColumn:'1 / -1',display:'block',minWidth:'0'});
  const heading=document.createElement('summary');heading.textContent='Présentation immersive';immersive.append(heading);
  const modeLabel=mode.closest('[data-field]');modeLabel.before(immersive);immersive.append(modeLabel);Object.assign(modeLabel.style,{display:'grid',maxWidth:'320px',marginBlock:'12px'});
  const content=document.createElement('div');immersive.append(content);const phases=document.createElement('div');Object.assign(phases.style,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 340px),1fr))',gap:'12px',alignItems:'start'});content.append(phases);
  const [catalog,translations]=await Promise.all([api('/api/event-illustrations'),api('/api/localization/catalog')]);if(!active())return null;
  for(const [phase,title] of [['opening','Ouverture'],['closing','Conclusion']]){
   const group=document.createElement('fieldset');const legend=document.createElement('legend');legend.textContent=title;group.append(legend);Object.assign(group.style,{display:'grid',gap:'10px',minWidth:'0',padding:'12px',border:'1px solid #59616b',borderRadius:'6px'});
   for(const [suffix,label] of [['title_key','Clé du titre traduit'],['description_key','Clé du texte traduit'],['illustration_code','Illustration']]){
    const input=get(phase+'_'+suffix);if(!input)continue;
    const field=input.closest('[data-field]');field.firstChild.textContent=label;group.append(field);Object.assign(field.style,{display:'grid',gap:'5px',minWidth:'0'});
    if(suffix.endsWith('_key')){
     input.hidden=true;
     field.firstChild.textContent=suffix==='title_key'?'Titre narratif':'Texte narratif';
     const source=translations.rows.find(row=>row.key===input.value);
     for(const language of ['en','fr']){
      const caption=document.createElement('span');caption.textContent=language==='en'?'Anglais':'Français';
      const text=document.createElement(suffix==='title_key'?'input':'textarea');
      text.dataset.sponsorText=phase+'_'+suffix;text.dataset.language=language;
      Object.assign(text.style,{width:'100%',boxSizing:'border-box'});if(suffix==='description_key')text.rows=3;
      text.maxLength=suffix==='title_key'?180:2000;text.value=source?.values?.[language]??'';
      text.addEventListener('input',()=>{
       if(!input.value&&text.value.trim())input.value='events.'+get('code').value+'.'+phase+'.'+suffix.replace('_key','');
      });
      field.append(caption,text);
     }
     const clear=document.createElement('button');clear.type='button';clear.textContent='Dissocier le texte';
     clear.onclick=()=>{input.value='';for(const text of field.querySelectorAll('[data-sponsor-text]'))text.value='';};field.append(clear);
    }
    if(suffix==='illustration_code'){
     input.readOnly=true;
     const preview=document.createElement('img');preview.className='asset-preview';preview.alt='';preview.width=1536;preview.height=512;Object.assign(preview.style,{width:'100%',height:'auto',aspectRatio:'3 / 1',objectFit:'contain'});
     const hint=document.createElement('p');hint.className='hint';
     const refresh=()=>{const item=catalog.find(e=>e.code===input.value);preview.hidden=!item?.available;if(item?.available)preview.src=item.src;else preview.removeAttribute('src');hint.textContent=item?.available?'':input.value?'Illustration absente ou indisponible':'Aucune illustration sélectionnée';};
     preview.onerror=()=>{preview.hidden=true;hint.textContent='Illustration indisponible';};
     const picker=document.createElement('div');const choose=document.createElement('button');choose.type='button';choose.textContent='Choisir dans la bibliothèque';
     choose.onclick=async()=>{if(picker.childElementCount){picker.replaceChildren();return;}choose.disabled=true;try{await attachIllustrationGallery({container:picker,api,active,onSelect:entry=>{input.value=entry.code;picker.replaceChildren();refresh();input.dispatchEvent(new Event('change',{bubbles:true}));}});}catch(e){status(e.message,true);}finally{choose.disabled=false;}};
     const clear=document.createElement('button');clear.type='button';clear.textContent='Dissocier';clear.onclick=()=>{input.value='';refresh();input.dispatchEvent(new Event('change',{bubbles:true}));};
     field.append(preview,hint,choose,clear,picker);refresh();
    }
   }
   phases.append(group);
  }
  const validation=document.createElement('div');validation.setAttribute('role','status');content.append(validation);
  const sync=()=>{
   const enabled=mode.value==='immersive';content.hidden=!enabled;content.style.display=enabled?'block':'none';
   const travel=triggers.find(t=>t.code===get('trigger_code').value)?.type==='travel';
   const warnings=[];
   for(const phase of ['opening','closing']){
    for(const suffix of ['title_key','description_key','illustration_code']){
     const input=get(phase+'_'+suffix);if(!input)continue;
     const missing=enabled&&travel&&!input.value.trim();
     input.setCustomValidity(missing?'Paramètre obligatoire pour un voyage immersif':'');
     if(missing)warnings.push('Champ obligatoire : '+phase+' / '+suffix);
     if(enabled&&suffix==='illustration_code'&&input.value&&!catalog.some(e=>e.code===input.value&&e.available))warnings.push('Illustration indisponible : '+input.value);
     if(enabled&&suffix.endsWith('_key')&&input.value){
      const texts=input.closest('[data-field]').querySelectorAll('[data-sponsor-text]');
      if([...texts].some(t=>!t.value.trim()))warnings.push('Traduction manquante : '+phase+' / '+suffix);
      if([...texts].some(t=>t.value.length>(suffix==='title_key'?100:600)))warnings.push('Texte potentiellement trop long : '+phase+' / '+suffix);
     }
    }
   }
   validation.replaceChildren(...warnings.map(message=>{const p=document.createElement('p');p.className='hint';p.textContent=message;return p;}));
  };
  content.addEventListener('input',sync);content.addEventListener('change',sync);content.addEventListener('click',()=>queueMicrotask(sync));get('trigger_code').addEventListener('change',sync);
  mode.addEventListener('change',sync);immersive.open=mode.value==='immersive';sync();
 }
 const section=document.createElement('section');section.className='sp-editor-section';section.dataset.systematicEffects='';
 function renderLinks(){
 section.replaceChildren();
 const node=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
 section.append(node('h3','Effets systématiques'),node('p','Appliqués à chaque occurrence : démarrage, résolution, puis fin.'));
 const phases=node('div');phases.className='event-effect-phases';
 for(const phase of ['start','end']){
  const group=node('div');group.className='event-effect-phase';
  group.append(node('h4',phase==='start'?'1. Démarrage — avant la résolution':'3. Fin — après la résolution'));
  const rows=links.filter(x=>x.phase===phase);
  const list=node('ol');list.className='event-effect-list';
  if(!rows.length)group.append(node('p','Aucun effet associé'));
  for(const [i,row] of rows.entries()){
   const line=node('li'),name=node('span',labelFor('effects',effects.find(e=>e.code===row.effect_code)??{code:row.effect_code}));line.append(name);
   for(const [label,step,description] of [['↑',-1,'Monter'],['↓',1,'Descendre'],['×',0,'Retirer']]){
    const b=node('button',label);b.type='button';b.className='secondary';b.title=description;b.setAttribute('aria-label',description+' '+name.textContent);b.disabled=step!==0&&!rows[i+step];b.onclick=()=>{const a=links.indexOf(row);if(!step)links.splice(a,1);else{const j=links.indexOf(rows[i+step]);[links[a],links[j]]=[links[j],links[a]];}renderLinks();};line.append(b);
   }list.append(line);
  }group.append(list);
  const controls=node('div');controls.className='event-effect-add';
  const select=node('select');select.setAttribute('aria-label','Effet à ajouter : '+phase);select.add(new Option('— Choisir un effet —',''));
  for(const e of effects.filter(e=>!e.archived&&e.modality==='instant'&&allowedRow(e)&&!rows.some(x=>x.effect_code===e.code)).sort((a,b)=>labelFor('effects',a).localeCompare(labelFor('effects',b),undefined,{sensitivity:'base'})))select.add(new Option(labelFor('effects',e),e.code));
  const add=node('button','Associer');add.type='button';add.className='secondary';add.disabled=true;select.onchange=()=>{add.disabled=!select.value;};add.onclick=()=>{if(select.value&&!rows.some(x=>x.effect_code===select.value)){links.push({phase,effect_code:select.value});renderLinks();}};controls.append(select,add);group.append(controls);phases.append(group);
 }section.append(phases);
 }
 fields.querySelector('[data-systematic-effects]')?.remove();fields.append(section);renderLinks();
 const csv=document.createElement('div');csv.dataset.systematicCsv='';
 const exportCsv=document.createElement('button');exportCsv.type='button';exportCsv.textContent='Exporter les effets systématiques (CSV)';
 exportCsv.onclick=()=>{const order={start:0,end:0};const text=['phase;sort_order;effect_code',...links.map(x=>[x.phase,order[x.phase]++,x.effect_code].join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='event-effects-'+get('code').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const importCsv=document.createElement('input');importCsv.type='file';importCsv.accept='.csv,text/csv';importCsv.setAttribute('aria-label','Importer les effets systématiques CSV');
 importCsv.onchange=async()=>{try{const file=importCsv.files[0];if(!file)return;if(file.size>512000)throw Error('CSV trop volumineux');const lines=(await file.text()).replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);if(!active())return;if(lines.shift()!=='phase;sort_order;effect_code'||lines.length>200)throw Error('CSV incompatible');const next=[],seen=new Set(),positions=new Set();for(const line of lines){const parts=line.split(';'),[phase,order,id]=parts;if(parts.length!==3||!['start','end'].includes(phase)||!/^\d{1,3}$/.test(order)||!effects.some(e=>e.code===id&&!e.archived&&e.modality==='instant')||seen.has(phase+':'+id)||positions.has(phase+':'+Number(order)))throw Error('Association CSV invalide : '+line);seen.add(phase+':'+id);positions.add(phase+':'+Number(order));next.push({phase,effect_code:id,order:Number(order)});}if(!confirm('Remplacer les associations de cet événement ? Enregistrez ensuite pour confirmer.'))return;links.splice(0,links.length,...next.sort((a,b)=>a.phase.localeCompare(b.phase)||a.order-b.order).map(({order,...x})=>x));renderLinks();}catch(e){status(e.message,true);}finally{importCsv.value='';}};
 csv.className='event-effect-csv';exportCsv.className='secondary';csv.append(exportCsv,importCsv);fields.querySelector('[data-systematic-csv]')?.remove();fields.append(csv);
 }
 if(configurationOnly)return ()=>links.map(x=>({...x}));
 let state,notification=null,lastOccurrence=null,busy=false,revision=0,pending=null,history=[],initial=null;
 panel.querySelector('[data-event-simulation-mode]')?.remove();
 const simulationModeLabel=document.createElement('label');simulationModeLabel.dataset.eventSimulationMode='';simulationModeLabel.textContent='Présentation de la simulation';
 const simulationMode=document.createElement('select');simulationMode.add(new Option('Technique — état avant / après','technical'));simulationMode.add(new Option('Immersive — modale événementielle','immersive'));simulationMode.options[1].disabled=false;
 const modeHint=document.createElement('span');modeHint.className='hint';modeHint.textContent='Le mode immersif utilise uniquement un état fictif. Le mode technique reste disponible pour comparer les résultats.';
 simulationModeLabel.append(simulationMode,modeHint);q('run').parentElement.before(simulationModeLabel);
 let immersiveSession=null,immersiveInput=null;
 const choicesPanel=document.createElement('div');choicesPanel.dataset.eventChoices='';q('result').after(choicesPanel);
 function renderChoices(choices=[]){choicesPanel.replaceChildren();for(const choice of choices){const b=document.createElement('button');b.type='button';b.textContent=(translate(choice.name_key)||choice.code)+(choice.available?'':' — '+choice.reason);b.title=translate(choice.description_key)||'';b.disabled=!choice.available;b.onclick=()=>runChoice(choice.code);choicesPanel.append(b);}}
 async function runChoice(choiceCode){if(busy||!pending)return;busy=true;choicesPanel.querySelectorAll('button').forEach(b=>b.disabled=true);try{const p=await api('/api/mechanics/events/resume','POST',{state,eventContinuation:pending,choiceCode});if(!active())return;acceptResult(p);immersiveSession?.presentResult(p);}catch(e){if(active()){showError(e);renderChoices(pendingChoices);}if(immersiveSession)throw e;}finally{busy=false;if(active())q('run').disabled=!!pending||!!immersiveSession;}}
 async function runAutomatic(){
  if(busy||!pending)throw Error('Aucun choix fictif en attente');
  busy=true;
  try{
   let result;const automaticTrace=[];
   for(let i=0;pending&&i<100;i++){
    result=await api('/api/mechanics/events/resume','POST',{state,eventContinuation:pending,automatic:true});
    if(!active())throw Error('Simulation inactive');
    automaticTrace.push(...(result.trace??[]));
    acceptResult(result);
   }
   if(pending)throw Error('Limite de reprises automatiques atteinte');
   if(result)immersiveSession?.presentResult({...result,trace:automaticTrace});
  }catch(error){
   if(active()){showError(error);if(pending)immersiveSession?.presentResult({after:state,eventContinuation:pending,choices:pendingChoices,executionMode:pending.executionMode,automaticChoices:pending.automaticChoices});}
   throw error;
  }finally{busy=false;if(active())q('run').disabled=!!pending||!!immersiveSession;}
 }
 let pendingChoices=[];
 function acceptResult(p){state=p.after;history.push(...(p.cascade??[]));pending=p.eventContinuation??null;pendingChoices=p.choices??[];renderChoices(pendingChoices);renderState(initial??p.before,p.after,history);q('result').textContent=pending?'Choix en attente':'Événement résolu';lastOccurrence=p.lastOccurrence;notification=p.notification;q('notification').textContent=notification?(translate(notification.message_key)||notification.message_key)+' — non lue':'Aucune notification';q('read').disabled=!notification;q('run').disabled=!!pending;}
 const effectName=code=>labelFor('effects',effects.find(e=>e.code===code)??{code});
 const resolutionName=id=>labelFor('resolutions',resolutions.find(r=>r.code===id)??{code:id});
 const traceLabel=x=>effectName(x.code)+(x.character_id?' · Joueur '+x.character_id:'')+' : '+String(x.before??'—')+' → '+String(x.after??'—');
 const rosterInput=document.createElement('input');rosterInput.type='text';rosterInput.value='20, 50, 95, 100';const rosterLabel=document.createElement('label');rosterLabel.textContent='Fatigues initiales des joueurs (séparées par des virgules)';rosterLabel.append(rosterInput);q('initial-fatigue').parentElement.after(rosterLabel);
 if(![...q('trigger').options].some(o=>o.value==='travel'))q('trigger').add(new Option('Voyage','travel'));
 const syncRoster=()=>{const travel=q('trigger').value==='travel';rosterLabel.hidden=!travel;rosterLabel.style.display=travel?'':'none';const individual=q('initial-fatigue').parentElement;individual.hidden=travel;individual.style.display=travel?'none':'';q('medical').hidden=travel;q('medical').style.display=travel?'none':'';};q('trigger').addEventListener('change',syncRoster);
 const syncTrigger=()=>{const type=triggers.find(t=>t.code===get('trigger_code').value)?.type;if(type&&[...q('trigger').options].some(o=>o.value===type))q('trigger').value=type;syncRoster();};
 get('trigger_code').addEventListener('change',syncTrigger);
 const renderState=(before,after,cascade=[])=>{
  const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=String(value);return el;};
  const body=q('comparison');body.replaceChildren();
  for(const [key,label] of [['ma','MA'],['st','ST'],['ag','AG'],['av','AV'],['fatigue','Fatigue'],['morale','Moral'],['popularity','Popularité'],['treasury','Trésorerie']]){
   if(q('trigger').value==='travel'&&key!=='treasury')continue;
   const value=s=>s.effective?.[key]??s[key];const tr=node('tr','');tr.append(node('th',label),node('td',value(before)),node('td',value(after)));body.append(tr);
  }
  for(const p of after.roster??[]){const tr=node('tr','');tr.append(node('th','Fatigue joueur '+p.id),node('td',before.roster?.find(x=>x.id===p.id)?.fatigue??p.fatigue),node('td',p.fatigue));body.append(tr);}
  q('medical').textContent='Blessures : '+(after.injuries.join(', ')||'aucune')+' · Indisponibilité médicale : '+(after.medically_unavailable?'oui':'non');
  const list=q('active-effects');list.replaceChildren();
  for(const e of after.active){
   const duration=e.modality==='hours'?'jusqu’au '+new Date(e.expires_at).toLocaleString('fr-FR')+' ('+Math.max(0,Math.ceil((Date.parse(e.expires_at)-Date.now())/60000))+' min restantes)':e.modality==='matches'?e.remaining+' match(s) restant(s)':e.modality==='days'?e.remaining+' jour(s) restant(s)':e.modality==='equipment'?'tant que l’objet est équipé':'tant que la condition est satisfaite';
   list.append(node('li',effectName(e.code)+(e.type==='stat_delta'?' · '+String(e.metric).toUpperCase()+' '+(e.delta>0?'+':'')+e.delta:'')+' · '+duration));
  }if(!after.active.length)list.append(node('li','Aucun effet actif'));
  const trace=q('cascade');trace.replaceChildren();
  for(const [i,step] of cascade.entries()){
   const li=node('li',(i===0?'Résolution principale':'Résolution secondaire')+' : '+resolutionName(step.resolution_code)+(step.face!=null?' · Face '+step.face:step.weight!=null?' · Poids '+step.weight:''));
   const details=node('ul','');for(const e of step.effects??[])details.append(node('li',traceLabel(e)));if(details.children.length)li.append(details);trace.append(li);
  }if(!cascade.length)trace.append(node('li','Aucune résolution exécutée'));
 };
 const reset=()=>{syncTrigger();const treasury=q('initial-treasury').valueAsNumber,fatigue=q('trigger').value==='travel'?50:q('initial-fatigue').valueAsNumber;if(!Number.isSafeInteger(treasury)||treasury<0||!Number.isSafeInteger(fatigue)||fatigue<0||fatigue>100)throw Error('Trésorerie ou fatigue initiale invalide');q('error').hidden=true;revision++;pending=null;pendingChoices=[];history=[];initial=null;renderChoices();q('run').disabled=false;state={ma:4,st:4,ag:2,av:9,popularity:10,fatigue,morale:70,coach_popularity:10,treasury,injuries:[],skills:[],inventory:{},active:[]};syncTrigger();if(q('trigger').value==='travel'){const values=rosterInput.value.split(',').map(v=>v.trim());if(values.some(v=>!/^\d+$/.test(v)||Number(v)>100))throw Error('Fatigues fictives invalides (0 à 100)');state.roster=values.map((v,i)=>({id:String(i+1),fatigue:Number(v)}));}notification=null;lastOccurrence=null;q('result').textContent='État initial';renderState(state,state);syncTrigger();q('notification').textContent='Aucune notification';q('read').disabled=true;};
 const refresh=async()=>{const n=++revision;const id=get('resolution_code').value;q('forced').replaceChildren(new Option('Aléatoire',''));if(!id)return;try{const p=await api('/api/mechanics/resolutions/'+id);if(active()&&n===revision)for(const o of p.outcomes)q('forced').add(new Option(o.face!=null?'Face '+o.face:o.weight!=null?'Résultat pondéré '+(p.outcomes.indexOf(o)+1):'Résultat unique',o.code));}catch(e){if(active())status(e.message,true);}};
 get('resolution_code').addEventListener('change',refresh);
 const showError=e=>{q('error').textContent='Erreur : '+e.message;q('error').hidden=false;};
 q('reset').onclick=()=>{if(!busy&&!immersiveSession)try{reset();}catch(e){showError(e);}};
 q('read').onclick=()=>{if(notification&&!busy){notification={...notification,read:true};q('notification').textContent=(translate(notification.message_key)||notification.message_key)+' — lue (aucun effet réappliqué)';q('read').disabled=true;}};
 function buildPreviewInput(){
   const event={code:get('code').value||'preview',trigger_code:get('trigger_code').value,condition_code:get('condition_code').value||null,resolution_code:get('resolution_code').value,probability:Number(get('probability').value),cooldown_days:Number(get('cooldown_days').value),name_key:get('name_key').value};
   if(get('probability').value===''||get('cooldown_days').value==='')throw Error('Compléter probabilité et carence');
   const context={trigger:q('trigger').value,date:q('date').value,lastOccurrence,...Object.fromEntries(['active','tavern_accessible','in_match','available'].map(k=>[k,q(k).checked]))};
   if(context.trigger==='travel'&&!state.roster)throw Error('Réinitialiser la simulation pour définir l’effectif fictif');
   return structuredClone({event,context,state,...(simulationOnly?{}:{systematic_effects:links}),presentationMode:simulationMode.value==='immersive'?'immersive':'legacy',forceOccurrence:q('force').checked,forcedCode:q('forced').value||null});
 }
 async function runSimulation(){
  if(busy||pending)return;busy=true;q('run').disabled=true;q('error').hidden=true;
  const n=++revision;
  try{
   const input=immersiveInput??buildPreviewInput();
    const p=await api('/api/mechanics/events/preview','POST',input);
   if(!active()||n!==revision)return;
   if(p.status==='pending_choice'){initial=p.before;history=[];acceptResult(p);immersiveSession?.presentResult(p);return;}
   const reasons={insufficient_treasury:'Trésorerie insuffisante',fatigue_limit:'Limite de fatigue dépassée (100 maximum)',medical_unavailability:'Indisponibilité médicale active',active_training_bonus:'Bonus d’entraînement déjà actif',trigger:'Déclencheur différent',condition:'Condition non satisfaite',cooldown:'Carence ou occurrence quotidienne déjà traitée',probability:'Tirage de probabilité négatif',occurred:'Événement survenu'};
   q('result').textContent=(reasons[p.reason]??p.reason)+ (input.context.trigger==='travel'?' · Trésorerie '+p.before.treasury+' → '+p.after.treasury+' PO':' · Fatigue '+p.before.effective.fatigue+' → '+p.after.effective.fatigue+' · ST '+p.before.strength+' → '+p.after.strength+' · Moral '+p.after.effective.morale+' · Popularité '+p.after.effective.popularity+' · Blessures '+(p.after.injuries.join(', ')||'aucune'))+(p.outcome?' · '+(p.outcome.face!=null?'Face '+p.outcome.face:'Résultat sélectionné'):'')+(p.trace.length?' · '+p.trace.map(traceLabel).join(' ; '):'');
   renderState(p.before,p.after,p.cascade??[]);
   if(p.occurred){lastOccurrence=p.lastOccurrence;notification=p.notification;q('notification').textContent=(translate(notification.message_key)||notification.message_key)+' — non lue';q('read').disabled=false;}
   immersiveSession?.presentResult(p);
    if(p.occurred)state=p.after;
  }catch(e){if(active()){showError(e);q('result').textContent='Simulation interrompue — état conservé';renderState(state,state);}if(immersiveSession)throw e;}finally{busy=false;if(active())q('run').disabled=!!pending||!!immersiveSession;}
 }
 q('run').onclick=async()=>{
  if(busy||pending||immersiveSession)return;
  if(simulationMode.value!=='immersive')return runSimulation();
  try{
   busy=true;q('run').disabled=true;
   immersiveInput=buildPreviewInput();
   const catalog=await api('/api/event-illustrations');if(!active())return;
   const illustrationCatalog=Object.fromEntries(catalog.map(e=>[e.code,e.filename??e.file]));
   const configuration=Object.fromEntries(['opening_title_key','opening_description_key','opening_illustration_code','closing_title_key','closing_description_key','closing_illustration_code'].map(key=>[key,get(key)?.value||record[key]||null]));
   const css='/static/roughby-event-modal.css';
   if(!document.querySelector('link[href="'+css+'"]')){const link=document.createElement('link');link.rel='stylesheet';link.href=css;document.head.append(link);}
   immersiveSession=createEventSimulationModal({translate,illustrationCatalog,onStart:runSimulation,onChoice:runChoice,onInterrupt:runAutomatic,onComplete:()=>{immersiveSession=null;immersiveInput=null;simulationMode.disabled=false;q('run').disabled=!!pending;}});
   simulationMode.disabled=true;immersiveSession.open(configuration,state);
  }catch(e){immersiveSession=null;simulationMode.disabled=false;showError(e);}
  finally{busy=false;if(active())q('run').disabled=!!pending||!!immersiveSession;}
 };
 q('initial-treasury').value='1000';q('initial-fatigue').value='50';q('date').value='2026-01-01';q('run').disabled=false;panel.hidden=false;reset();await refresh();return ()=>links.map(x=>({...x}));
}
