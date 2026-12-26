import {encodeStructuredCsv,decodeStructuredCsv} from '/components/reference-csv.mjs';
import {attachSimulation} from '/editors/simulation.mjs';
export async function attachResolutionEditor({translate=k=>k,readTranslation=()=>null,labelFor,allowedRow,fields,panel,api,record,duplicate,active,status}){
 const get=k=>fields.querySelector('[name="'+k+'"]');
 const code=get('code'),method=get('method'),sides=get('dice_sides');
 const tbody=panel.querySelector('tbody'),result=panel.querySelector('[data-result]'),forced=panel.querySelector('[data-forced]');
 let entries=[],serial=0,automaticChoice=null;const collapsed=new WeakSet();
 const table=tbody.closest('table');panel.querySelector('[data-resolution-cards]')?.remove();const cards=document.createElement('div');cards.dataset.resolutionCards='';cards.style.cssText='display:grid;gap:12px;margin:12px 0';table.after(cards);table.style.display='none';
 const effects=await api('/api/references/effects');if(!active())return null;
 const resolutions=await api('/api/references/resolutions');if(!active())return null;
 const conditions=await api('/api/references/conditions');if(!active())return null;
 const illustrations=await api('/api/event-illustrations');if(!active())return null;
 const effectLabels={health_delta:'Santé',health_restore:'Restauration',strength_delta:'Force',reputation_delta:'Réputation',treasury_delta:'Trésorerie'};
 const effectLabel=e=>labelFor('effects',e);
 const sorted=(rows,label)=>[...rows].sort((a,b)=>label(a).localeCompare(label(b),undefined,{sensitivity:'base',numeric:true}));
 const choiceOption=[...method.options].find(o=>o.value==='choice');if(choiceOption&&choiceOption.textContent==='choice')choiceOption.textContent='Choix';
 const source=record.code||record.sourceCode;
 if(source){const saved=await api('/api/mechanics/resolutions/'+source);if(!active())return null;automaticChoice=saved.resolution?.automatic_choice_code??null;entries=saved.outcomes.map(x=>({...x,code:duplicate?code.value+'_'+(saved.outcomes.indexOf(x)+1):x.code,original:!duplicate,...(duplicate?{_source_name_key:x.name_key,_source_description_key:x.description_key,name_key:null,description_key:null}:{}),effects:[...(x.effects??[])]}));}
 if(duplicate&&automaticChoice){const index=entries.findIndex(x=>x.code===automaticChoice);automaticChoice=index>=0?entries[index].code:null;}
 const make=(face=null,weight=null)=>({code:'',face,weight,original:false,effects:[],next_resolution_code:null});
 function payload(){
  return {resolution:{code:code.value,method:method.value,dice_sides:method.value==='dice'?Number(sides.value):null,automatic_choice_code:method.value==='choice'&&entries.some(x=>x.code===automaticChoice&&!x.availability_condition_code)?automaticChoice:null},outcomes:entries.map(x=>({code:x.code,face:method.value==='dice'?x.face:null,weight:method.value==='weighted'?x.weight:null,effects:[...x.effects],next_resolution_code:x.next_resolution_code??null,narrative_mode:x.narrative_mode??'narrative',illustration_code:x.illustration_code??null,...(method.value==='choice'?{name_key:x.name_key??'',description_key:x.description_key??'',availability_condition_code:x.availability_condition_code||null}:{name_key:x.name_key??null,description_key:x.description_key??null})}))};
 }
 function render(){
  tbody.replaceChildren();cards.replaceChildren();forced.replaceChildren(new Option('— Choisir —',''));result.textContent='';
  const isChoice=method.value==='choice';
  sides.disabled=method.value!=='dice';if(sides.disabled)sides.value='';
  const sidesLabel=sides.closest('label');if(sidesLabel)sidesLabel.hidden=sides.disabled;
  panel.querySelector('[data-add]').textContent=isChoice?'Ajouter un choix':'Ajouter un résultat pondéré';
  panel.querySelector('[data-generate]').hidden=!['dice','fixed'].includes(method.value);panel.querySelector('[data-generate]').style.display=['dice','fixed'].includes(method.value)?'':'none';panel.querySelector('[data-add]').hidden=!['weighted','choice'].includes(method.value);panel.querySelector('[data-add]').style.display=['weighted','choice'].includes(method.value)?'':'none';
  const headers=tbody.closest('table')?.querySelectorAll('thead th');if(headers?.length>=2){headers[0].textContent='Résultat';headers[1].textContent=isChoice?'Paramètres du choix':method.value==='dice'?'Face':method.value==='weighted'?'Poids':'Type';}
  panel.querySelector('[data-add]').disabled=!['weighted','choice'].includes(method.value);
  panel.querySelector('[data-random]').disabled=method.value==='choice';panel.querySelector('[data-force]').disabled=method.value==='choice';
  panel.querySelector('[data-generate]').disabled=!['dice','fixed'].includes(method.value);
  for(const [i,row] of entries.entries()){
   const tr=document.createElement('div');tr.style.cssText='display:grid;gap:12px';
   const field=(key,type,val,readonly=false)=>{const td=document.createElement('div'),input=document.createElement('input');input.type=type;input.value=val??'';input.readOnly=readonly;input.setAttribute('aria-label',key+' '+(i+1));if(key==='code'){input.title=row.code;input.onchange=()=>{input.title=input.value;};}if(type==='number')input.step='any';input.oninput=()=>{row[key]=type==='number'?(input.value===''?null:Number(input.value)):input.value;serial++;result.textContent='';syncForced();};td.append(input);tr.append(td);};
   field('code','text',row.code,row.original);
   const codeCell=tr.lastElementChild,codeInput=codeCell.querySelector('input');
   const heading=document.createElement('strong');heading.textContent=method.value==='dice'?'Face '+row.face:method.value==='choice'?'Choix '+(i+1):method.value==='fixed'?'Résultat unique':'Résultat '+(i+1);
   const technical=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Code technique';technical.append(summary,codeInput);codeCell.append(heading,technical);
   if(method.value==='dice')field('face','number',row.face);
   else if(method.value==='weighted')field('weight','number',row.weight);
   else if(method.value==='choice'){
    const td=document.createElement('div');td.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px';
    for(const [key,label,suffix] of [['name_key','Libellé du choix','name'],['description_key','Description du choix','description']]){
     const wrapper=document.createElement('label');wrapper.textContent=label;wrapper.style.display='block';wrapper.style.marginBottom='0';wrapper.style.minWidth='0';
     if(!row[key]||duplicate&&row[key]===row['_source_'+key])row[key]='resolutions.'+row.code+'.'+suffix;
     for(const [language,languageLabel] of [['en','Anglais'],['fr','Français']]){
      const input=document.createElement(suffix==='description'?'textarea':'input');input.style.width='100%';input.placeholder=languageLabel;input.style.boxSizing='border-box';if(suffix==='description')input.rows=2;
      const draftKey=key+'_'+language;const savedKey=row['_source_'+key]??row[key];
      const message=readTranslation(savedKey,language);
      input.value=row[draftKey]??(message?.source===language?message.text:'');
      input.required=language==='en';input.setAttribute('aria-label',label+' — '+languageLabel);
      input.oninput=()=>{row[draftKey]=input.value;serial++;result.textContent='';syncForced();};wrapper.append(input);
     }
     const details=document.createElement('details'),caption=document.createElement('summary');caption.textContent='Clé technique';const technicalKey=document.createElement('code');technicalKey.textContent=row[key];details.append(caption,technicalKey);wrapper.append(details);td.append(wrapper);
    }
    const condition=document.createElement('select');condition.setAttribute('aria-label','Condition de disponibilité du choix '+(i+1));condition.add(new Option('— Sans condition —',''));for(const c of sorted(conditions.filter(c=>!c.archived&&(allowedRow(c)||c.code===row.availability_condition_code)),c=>labelFor('conditions',c)))condition.add(new Option(labelFor('conditions',c),c.code));if(row.availability_condition_code&&![...condition.options].some(o=>o.value===row.availability_condition_code))condition.add(new Option(row.availability_condition_code,row.availability_condition_code));const conditionLabel=document.createElement('label');conditionLabel.textContent='Disponibilité';conditionLabel.style.display='block';condition.style.width='100%';conditionLabel.append(condition);condition.value=row.availability_condition_code??'';condition.onchange=()=>{row.availability_condition_code=condition.value||null;if(row.availability_condition_code&&automaticChoice===row.code)automaticChoice=null;serial++;render();};td.append(conditionLabel);tr.append(td);
   }else{const td=document.createElement('div');td.textContent='Unique';tr.append(td);}
   const links=document.createElement('div');links.className='effect-links';
   const list=document.createElement('ol');
   const change=()=>{serial++;result.textContent='';render();};
   for(const [j,id] of row.effects.entries()){
    const li=document.createElement('li'),label=document.createElement('span');label.textContent=effectLabel(effects.find(e=>e.code===id)??{code:id,type:'inconnu',value:''});li.append(label);
    for(const [text,step] of [['↑',-1],['↓',1]]){
     const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=text;b.setAttribute('aria-label',(step<0?'Monter ':'Descendre ')+id);b.disabled=j+step<0||j+step>=row.effects.length;b.onclick=()=>{[row.effects[j],row.effects[j+step]]=[row.effects[j+step],row.effects[j]];change();};li.append(b);
    }
    const del=document.createElement('button');del.type='button';del.className='secondary';del.textContent='×';del.title='Retirer l’effet';del.setAttribute('aria-label','Retirer l’effet '+id+' du résultat '+(i+1));del.onclick=()=>{row.effects.splice(j,1);change();};li.append(del);list.append(li);
   }
   if(!row.effects.length){const empty=document.createElement('p');empty.textContent='Aucun effet';links.append(empty);}
   links.append(list);
   const select=document.createElement('select');select.setAttribute('aria-label','Ajouter un effet au résultat '+(i+1));select.add(new Option('— Choisir un effet —',''));
   for(const e of sorted(effects.filter(e=>!e.archived&&allowedRow(e)&&!row.effects.includes(e.code)),effectLabel))select.add(new Option(effectLabel(e),e.code));
   const add=document.createElement('button');add.type='button';add.className='secondary';add.textContent='Associer';add.disabled=true;select.onchange=()=>{add.disabled=!select.value;};add.onclick=()=>{if(select.value&&!row.effects.includes(select.value)&&row.effects.length<100){row.effects.push(select.value);change();}};
   tr.append(links);
   const addCell=document.createElement('div'),addGroup=document.createElement('div');addGroup.className='resolution-add-effect';add.textContent='Associer';add.setAttribute('aria-label','Associer l’effet sélectionné');add.title='Associer l’effet sélectionné';addGroup.append(select,add);addCell.append(addGroup);tr.append(addCell);
   const secondary=document.createElement('select');secondary.setAttribute('aria-label','Résolution secondaire du résultat '+(i+1));secondary.add(new Option('— Aucune résolution secondaire —',''));
   for(const r of sorted(resolutions.filter(r=>r.code!==code.value&&!r.archived&&(allowedRow(r)||r.code===row.next_resolution_code)),r=>labelFor('resolutions',r)))secondary.add(new Option(labelFor('resolutions',r),r.code));
   if(row.next_resolution_code&&!Array.from(secondary.options).some(o=>o.value===row.next_resolution_code))secondary.add(new Option(row.next_resolution_code,row.next_resolution_code));
   secondary.value=row.next_resolution_code??'';secondary.onchange=()=>{row.next_resolution_code=secondary.value||null;serial++;result.textContent='';};const secondaryCell=document.createElement('div');secondaryCell.append(secondary);tr.append(secondaryCell);
   const td=document.createElement('div'),remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.title='Retirer le résultat';remove.setAttribute('aria-label','Retirer le résultat '+(i+1));remove.onclick=()=>{if(row.original&&!confirm('Retirer explicitement ce résultat ? Les références existantes peuvent bloquer l’enregistrement.'))return;entries.splice(i,1);serial++;render();};td.append(remove);
   const card=document.createElement('details');card.style.cssText='border:1px solid #46505c;border-radius:8px;padding:12px;min-width:0';card.open=!collapsed.has(row);
   const head=document.createElement('summary');head.style.cssText='cursor:pointer;font-weight:600;padding:4px 0';head.textContent=heading.textContent+(isChoice&&(row.name_key_fr||row.name_key_en)?' — '+(row.name_key_fr||row.name_key_en):'');card.append(head);card.ontoggle=()=>{if(card.open)collapsed.delete(row);else collapsed.add(row);};
   const parameter=tr.children[1];const controls=document.createElement('div');controls.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px';
   const labelBlock=(label,content)=>{const box=document.createElement('div');box.style.minWidth='0';const h=document.createElement('strong');h.textContent=label;h.style.display='block';h.style.marginBottom='6px';box.append(h,content);return box;};
   if(isChoice){const availability=parameter.lastElementChild;parameter.removeChild(availability);controls.append(availability);}
   controls.append(labelBlock('Résolution secondaire',secondary));secondary.style.width='100%';
   const effectBox=labelBlock('Effets associés (dans l’ordre)',links);effectBox.append(addGroup);select.style.flex='1';select.style.minWidth='0';addGroup.style.cssText='display:flex;gap:8px;align-items:center';
   const footer=document.createElement('div');footer.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px';remove.textContent='Supprimer ce résultat';remove.className='secondary';footer.append(technical,remove);
   tr.replaceChildren();if(isChoice)tr.append(parameter);else if(method.value!=='fixed')tr.append(labelBlock(method.value==='dice'?'Face':'Poids',parameter));tr.append(effectBox,controls);
   const immersive=document.createElement('details');const caption=document.createElement('summary');caption.textContent='Présentation immersive';immersive.append(caption);
   const modeLabel=document.createElement('label');modeLabel.textContent=isChoice?'Présentation après le choix':'Mode narratif';const mode=document.createElement('select');mode.add(new Option('Narratif','narrative'));mode.add(new Option('Silencieux','silent'));mode.value=row.narrative_mode??'narrative';mode.onchange=()=>{row.narrative_mode=mode.value;serial++;};modeLabel.append(mode);immersive.append(modeLabel);
   if(!isChoice){
    const narrative=document.createElement('div');narrative.hidden=mode.value==='silent';
    for(const [key,label,suffix] of [['name_key','Titre narratif','name'],['description_key','Texte narratif','description']]){
     const wrapper=document.createElement('label');wrapper.textContent=label;
     for(const [language,languageLabel] of [['en','Anglais'],['fr','Français']]){
      const input=document.createElement(suffix==='description'?'textarea':'input');input.placeholder=languageLabel;input.setAttribute('aria-label',label+' — '+languageLabel);
      input.maxLength=suffix==='description'?2000:180;
      const draftKey=key+'_'+language;const savedKey=row['_source_'+key]??row[key];
      const message=savedKey?readTranslation(savedKey,language):null;
      input.value=row[draftKey]??(message?.source===language?message.text:'');
      input.oninput=()=>{row[draftKey]=input.value;if(!row[key]&&input.value.trim())row[key]='resolutions.'+row.code+'.'+suffix;serial++;};wrapper.append(input);
     }
     narrative.append(wrapper);
    }
    mode.addEventListener('change',()=>{narrative.hidden=mode.value==='silent';});immersive.append(narrative);
   }
   const imageLabel=document.createElement('label');imageLabel.textContent='Illustration';const image=document.createElement('select');image.add(new Option('— Illustration de secours —',''));
   for(const entry of illustrations.filter(e=>!e.archived||e.code===row.illustration_code))image.add(new Option(entry.name+(entry.available?'':' · fichier absent'),entry.code));
   if(row.illustration_code&&![...image.options].some(o=>o.value===row.illustration_code))image.add(new Option(row.illustration_code,row.illustration_code));
   image.value=row.illustration_code??'';const preview=document.createElement('img');preview.className='asset-preview';preview.alt='';preview.width=1536;preview.height=512;
   const refreshImage=()=>{const entry=illustrations.find(e=>e.code===image.value);preview.hidden=!entry?.available;if(entry?.available)preview.src=entry.src;else preview.removeAttribute('src');};preview.onerror=()=>{preview.hidden=true;};
   image.onchange=()=>{row.illustration_code=image.value||null;serial++;refreshImage();};imageLabel.append(image,preview);immersive.append(imageLabel);refreshImage();
   if(isChoice){const fallback=document.createElement('label');fallback.textContent='Choix automatique par défaut';const check=document.createElement('input');check.type='checkbox';check.checked=automaticChoice===row.code;check.disabled=!!row.availability_condition_code;check.onchange=()=>{automaticChoice=check.checked?row.code:null;serial++;render();};fallback.prepend(check);immersive.append(fallback);}
   tr.append(immersive,footer);card.append(tr);cards.append(card);
  }
  syncForced();refreshWarnings();
 }
 function refreshWarnings(){
  let warning=panel.querySelector('[data-immersive-warnings]');
  if(!warning){warning=document.createElement('div');warning.dataset.immersiveWarnings='';warning.setAttribute('role','status');cards.before(warning);}
  const messages=[];
  if(method.value==='choice'){
   if(entries.length>4)messages.push('Plus de quatre choix : la présentation immersive utilisera une liste verticale.');
   const fallback=entries.find(x=>x.code===automaticChoice);
   if(!fallback)messages.push('Aucun choix automatique désigné : incompatible avec un événement immersif.');
   else{
    if(fallback.availability_condition_code)messages.push('Le choix automatique doit être inconditionnel.');
    const unsafe=fallback.effects.some(id=>{const e=effects.find(x=>x.code===id);return !e||!(e.modality==='instant'&&e.type==='stat_delta'&&((e.target==='team'&&e.metric==='treasury'&&Number(e.value)===0)||(e.target==='all_characters'&&e.metric==='fatigue'&&Number.isInteger(e.value))));});
    if(unsafe)messages.push('Le choix automatique comporte des effets à vérifier : sa gratuité doit être garantie.');
    if(fallback.next_resolution_code)messages.push('La gratuité et la terminaison de la cascade automatique seront vérifiées côté serveur.');
   }
  }
  for(const row of entries){
   if(row.illustration_code&&!illustrations.some(e=>e.code===row.illustration_code&&e.available))messages.push(row.code+' : illustration indisponible.');
   if(row.narrative_mode!=='silent'||method.value==='choice'){
    for(const key of ['name_key','description_key']){
     if(!row[key])continue;
     for(const language of ['en','fr']){
      const saved=readTranslation(row['_source_'+key]??row[key],language);
      const value=row[key+'_'+language]??(saved?.source===language?saved.text:'');
      if(!value.trim())messages.push(row.code+' : traduction '+language.toUpperCase()+' manquante.');
      else if(value.length>(key==='name_key'?100:600))messages.push(row.code+' : texte '+language.toUpperCase()+' potentiellement trop long.');
     }
    }
   }
  }
  warning.replaceChildren(...messages.map(message=>{const p=document.createElement('p');p.className='hint';p.textContent=message;return p;}));warning.hidden=!messages.length;
 }
 cards.addEventListener('input',refreshWarnings);cards.addEventListener('change',refreshWarnings);
 function syncForced(){const v=forced.value;forced.replaceChildren(new Option('— Choisir —',''));for(const x of entries)if(x.code)forced.add(new Option(method.value==='dice'?'Face '+x.face:method.value==='fixed'?'Résultat unique':method.value==='choice'?(x.name_key_fr||x.name_key_en||translate(x.name_key)||x.code):'Résultat '+(entries.indexOf(x)+1),x.code));forced.value=v;}
 function generate(){
  const n=method.value==='fixed'?1:Number(sides.value);
  if(!Number.isInteger(n)||n<1||n>100||(method.value==='dice'&&n<2)){status('Nombre de faces invalide (2 à 100).',true);return;}
  if(entries.some(x=>x.original)){status('Pour préserver les codes existants, ajustez les lignes manuellement ou dupliquez la résolution.',true);return;}
  entries=Array.from({length:n},(_,i)=>({...make(method.value==='dice'?i+1:null),code:code.value&&code.value.length<=73?code.value+'_'+(i+1):''}));serial++;render();
 }
 method.onchange=()=>{serial++;render();};sides.oninput=()=>{serial++;result.textContent='';};code.oninput=()=>{serial++;result.textContent='';};
 panel.querySelector('[data-generate]').onclick=generate;
 panel.querySelector('[data-add]').onclick=()=>{if(entries.length<100){entries.push({...make(null,method.value==='weighted'?1:null),code:code.value+'_'+crypto.randomUUID().replaceAll('-','').slice(0,12)});serial++;render();}};
 const test=async force=>{const n=++serial;try{const input=payload();if(!input.resolution.code)input.resolution.code='preview';const p=await api('/api/mechanics/resolutions/preview','POST',{...input,forcedCode:force?forced.value:null});if(active()&&n===serial)result.textContent='Résultat : '+(p.face!=null?'Face '+p.face:p.weight!=null?'Résultat pondéré':'Résultat unique')+' · Effets : '+(p.effects?.map(id=>effectLabel(effects.find(e=>e.code===id)??{code:id})).join(', ')||'aucun')+(p.next_resolution_code?' · Résolution secondaire : '+labelFor('resolutions',resolutions.find(r=>r.code===p.next_resolution_code)??{code:p.next_resolution_code}):'')+' — aucune écriture.';}catch(e){if(active()&&n===serial)status(e.message,true);}};
 panel.querySelector('[data-random]').onclick=()=>test(false);
 panel.querySelector('[data-force]').onclick=()=>test(true);
 const outcomeColumns=['code','face','weight','name_key','title_fr','title_en','description_key','description_fr','description_en','effects','next_resolution_code','illustration_code','narrative_mode','availability_condition_code','automatic_choice'];
 const outcomeTranslation=(row,key,language)=>{const saved=readTranslation(row['_source_'+key]??row[key],language);return row[key+'_'+language]??(saved?.source===language?saved.text:'');};
 const outcomeTools=document.createElement('div');outcomeTools.dataset.outcomeCsv='';outcomeTools.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0';
 const exportOutcomes=document.createElement('button');exportOutcomes.type='button';exportOutcomes.className='secondary';exportOutcomes.textContent='Exporter les résultats (CSV)';
 exportOutcomes.onclick=()=>{
  const rows=entries.map(row=>({code:row.code,face:method.value==='dice'?row.face:null,weight:method.value==='weighted'?row.weight:null,name_key:row.name_key,title_fr:outcomeTranslation(row,'name_key','fr'),title_en:outcomeTranslation(row,'name_key','en'),description_key:row.description_key,description_fr:outcomeTranslation(row,'description_key','fr'),description_en:outcomeTranslation(row,'description_key','en'),effects:row.effects,next_resolution_code:row.next_resolution_code,illustration_code:row.illustration_code,narrative_mode:row.narrative_mode??'narrative',availability_condition_code:method.value==='choice'?row.availability_condition_code:null,automatic_choice:method.value==='choice'?String(automaticChoice===row.code):''}));
  const text=encodeStructuredCsv(outcomeColumns,rows);const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='resultats-'+code.value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const importOutcomes=document.createElement('button');importOutcomes.type='button';importOutcomes.className='secondary';importOutcomes.textContent='Importer les résultats (CSV)';
 const outcomeFile=document.createElement('input');outcomeFile.type='file';outcomeFile.accept='.csv,text/csv';outcomeFile.hidden=true;
 importOutcomes.onclick=()=>outcomeFile.click();
 outcomeFile.onchange=async()=>{
  const version=serial;
  try{
   const file=outcomeFile.files[0];if(!file)return;if(file.size>2000000)throw Error('CSV trop volumineux (2 Mo maximum)');
   const parsed=decodeStructuredCsv(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
   if(!active()||version!==serial)return;
   if(!parsed.columns.includes('code')||parsed.columns.some(k=>!outcomeColumns.includes(k)))throw Error('Ligne 1 : colonnes inconnues ou code manquant');
   if(!parsed.rows.length)throw Error('Aucun résultat à importer');
   const draft=entries.map(x=>({...x,effects:[...x.effects]})),seen=new Set(),errors=[],changes=[];
   let fallback=automaticChoice,explicitFallback=null;
   const valid=/^[a-z][a-z0-9_]{0,79}$/;
   for(const {line,values:v} of parsed.rows){
    try{
     const has=k=>Object.hasOwn(v,k),id=v.code;
     if(!valid.test(id)||seen.has(id))throw Error('Code invalide ou dupliqué : '+id);seen.add(id);
     const index=draft.findIndex(x=>x.code===id),old=index<0?make():draft[index],row={...old,code:id,effects:[...old.effects]};
     const reference=(key,list,allow=()=>true)=>{if(!has(key))return;const value=v[key]||null;if(value&&value!==old[key]&&!list.some(x=>x.code===value&&!x.archived&&allow(x)))throw Error('Référence invalide : '+key+' = '+value);row[key]=value;};
     for(const [key,applicable] of [['face',method.value==='dice'],['weight',method.value==='weighted']]){
      if(!applicable){if(has(key)&&v[key]!=='')throw Error(key+' incompatible avec la méthode');continue;}
      if(has(key))row[key]=v[key]===''?null:Number(v[key]);
      if(!Number.isFinite(row[key])||row[key]<=0||key==='face'&&(!Number.isInteger(row[key])||row[key]>Number(sides.value)))throw Error(key+' invalide');
     }
     if(has('effects')){let ids;try{ids=v.effects===''?[]:JSON.parse(v.effects);}catch{throw Error('effects : tableau JSON attendu');}
      if(!Array.isArray(ids)||ids.length>100||new Set(ids).size!==ids.length||ids.some(x=>typeof x!=='string'||!old.effects.includes(x)&&!effects.some(e=>e.code===x&&!e.archived&&allowedRow(e))))throw Error('Liste des effets invalide');row.effects=ids;}
     reference('next_resolution_code',resolutions,x=>x.code!==code.value&&allowedRow(x));
     if(row.next_resolution_code===code.value)throw Error('Cascade vers la résolution courante');
     reference('illustration_code',illustrations);
     if(method.value==='choice')reference('availability_condition_code',conditions,allowedRow);
     else if(v.availability_condition_code||v.automatic_choice)throw Error('Paramètres de choix incompatibles');
     if(has('narrative_mode')){if(!['narrative','silent'].includes(v.narrative_mode))throw Error('Mode narratif invalide');row.narrative_mode=v.narrative_mode;}
     for(const [key,prefix,suffix,max] of [['name_key','title','name',180],['description_key','description','description',2000]]){
      if(has(key)){if(v[key]&&old[key]&&v[key]!==old[key])throw Error('Modification de clé technique interdite : '+key);if(v[key])row[key]=v[key];}
      for(const lang of ['fr','en'])if(has(prefix+'_'+lang)){const value=v[prefix+'_'+lang];if(value.length>max)throw Error(prefix+'_'+lang+' trop long');if(value===''&&outcomeTranslation(old,key,lang)!=='')throw Error('Effacement de traduction non pris en charge : '+prefix+'_'+lang);if(value!==''||row[key])row[key+'_'+lang]=value;}
      if(!row[key]&&(method.value==='choice'||['fr','en'].some(l=>row[key+'_'+l]?.trim())))row[key]='resolutions.'+id+'.'+suffix;
      if(method.value==='choice'&&!outcomeTranslation(row,key,'en').trim())throw Error(prefix+'_en obligatoire pour un choix');
     }
     if(method.value==='choice'&&has('automatic_choice')){
      if(!['','true','false'].includes(v.automatic_choice))throw Error('automatic_choice : true ou false attendu');
      if(v.automatic_choice==='true'){if(row.availability_condition_code||explicitFallback)throw Error('Choix automatique multiple ou conditionnel');explicitFallback=id;}
      else if(v.automatic_choice==='false'&&fallback===id)fallback=null;
     }
     if(index<0)draft.push(row);else draft[index]=row;
     changes.push({line,id,action:index<0?'Création':'Modification',row});
    }catch(e){errors.push('Ligne '+line+' : '+e.message);}
   }
   fallback=explicitFallback??fallback;
   if(draft.length>100)errors.push('Maximum de 100 résultats dépassé');
   if(method.value==='fixed'&&draft.length!==1)errors.push('Une résolution fixe doit avoir exactement un résultat');
   if(method.value==='dice'&&(draft.length!==Number(sides.value)||new Set(draft.map(x=>x.face)).size!==draft.length||draft.some(x=>!Number.isInteger(x.face)||x.face<1||x.face>Number(sides.value))))errors.push('Les faces doivent couvrir le dé sans doublon');
   if(fallback&&draft.some(x=>x.code===fallback&&x.availability_condition_code))errors.push('Le choix automatique doit être inconditionnel');
   const dialog=document.createElement('dialog');dialog.style.cssText='width:min(760px,90vw);max-height:85vh;overflow:auto;color:inherit;background:var(--panel-bg,#202630);border:1px solid #46505c;border-radius:8px;padding:20px';const title=document.createElement('h3');title.id='outcome-csv-preview-title';title.textContent='Prévisualisation de l’import CSV';dialog.setAttribute('aria-labelledby',title.id);dialog.append(title);
   const summary=document.createElement('p');summary.textContent=changes.filter(x=>x.action==='Création').length+' création(s), '+changes.filter(x=>x.action==='Modification').length+' modification(s). Aucun résultat supprimé.';dialog.append(summary);
   const list=document.createElement('div');list.style.cssText='max-height:50vh;overflow:auto;white-space:pre-wrap';
   for(const error of errors){const p=document.createElement('p');p.textContent=error;list.append(p);}
   for(const change of changes){const details=document.createElement('details'),head=document.createElement('summary'),body=document.createElement('pre');head.textContent='Ligne '+change.line+' — '+change.action+' : '+change.id+' — '+outcomeTranslation(change.row,'name_key','fr');body.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';const row=change.row;body.textContent=outcomeColumns.map(k=>{const translation={title_fr:['name_key','fr'],title_en:['name_key','en'],description_fr:['description_key','fr'],description_en:['description_key','en']}[k];const value=translation?outcomeTranslation(row,...translation):k==='automatic_choice'?fallback===row.code:row[k];return k+' : '+(Array.isArray(value)?JSON.stringify(value):value??'');}).join('\n');details.append(head,body);list.append(details);}
   dialog.append(list);
   const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Annuler';cancel.onclick=()=>dialog.close();
   const apply=document.createElement('button');apply.type='button';apply.textContent='Appliquer au brouillon';apply.disabled=errors.length>0;
   apply.onclick=()=>{if(!active()||version!==serial){dialog.close();return;}entries=draft;automaticChoice=fallback;serial++;dialog.close();render();status('Import appliqué au brouillon. Cliquez sur Enregistrer pour valider.');};
   cancel.className='secondary';const footer=document.createElement('div');footer.style.cssText='display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:16px';footer.append(cancel,apply);dialog.append(footer);dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
  }catch(e){if(active())status(e.message,true);}finally{outcomeFile.value='';}
 };
 outcomeTools.append(importOutcomes,exportOutcomes,outcomeFile);panel.querySelector('[data-outcome-csv]')?.remove();cards.before(outcomeTools);
 const csvTools=document.createElement('div');
 const exportLinks=document.createElement('button');exportLinks.type='button';exportLinks.textContent='Exporter les cascades (CSV)';
 exportLinks.onclick=()=>{const text=encodeStructuredCsv(['outcome_code','next_resolution_code'],entries.map(x=>({outcome_code:x.code,next_resolution_code:x.next_resolution_code??null})));const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='cascades-'+code.value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const importLinks=document.createElement('input');importLinks.type='file';importLinks.accept='.csv,text/csv';importLinks.setAttribute('aria-label','Importer les cascades CSV');
 importLinks.onchange=async()=>{try{const file=importLinks.files[0];if(!file)return;if(file.size>512000)throw Error('CSV trop volumineux');const text=(await file.text()).replace(/^\uFEFF/,'');if(!active())return;const lines=text.trimEnd().split(/\r?\n/);if(lines.shift()!=='outcome_code;next_resolution_code')throw Error('En-tête CSV incompatible');const changes=new Map(),valid=/^[a-z][a-z0-9_]{0,79}$/;for(const line of lines){const parts=line.split(';');const [id,next]=parts;if(parts.length!==2||!valid.test(id)||next&&!valid.test(next)||changes.has(id)||!entries.some(x=>x.code===id)||next&&(next===code.value||!resolutions.some(r=>r.code===next&&!r.archived)))throw Error('Association CSV invalide : '+line);changes.set(id,next||null);}if(!confirm('Appliquer '+changes.size+' association(s) à cet éditeur ? Enregistrez ensuite pour valider les cascades.'))return;for(const row of entries)if(changes.has(row.code))row.next_resolution_code=changes.get(row.code);serial++;render();}catch(e){status(e.message,true);}finally{importLinks.value='';}};
 csvTools.dataset.cascadeCsv='';csvTools.append(exportLinks,importLinks);panel.querySelector('[data-cascade-csv]')?.remove();panel.append(csvTools);
 payload.translations=()=>entries.flatMap(row=>['name_key','description_key'].flatMap(key=>['en','fr'].filter(language=>row[key+'_'+language]?.trim()||duplicate&&readTranslation(row['_source_'+key],language)?.source===language).map(language=>({key:row[key],language,value:(row[key+'_'+language]??readTranslation(row['_source_'+key],language)?.text??'').trim()})).filter(x=>x.key&&x.value)));
 panel.hidden=false;render();attachSimulation({translate,effectName:id=>effectLabel(effects.find(e=>e.code===id)??{code:id}),resolutionName:id=>id===code.value?'Résolution courante':labelFor('resolutions',resolutions.find(r=>r.code===id)??{code:id}),panel,api,payload,forced,active,status});return payload;
}
