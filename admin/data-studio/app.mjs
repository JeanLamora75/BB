import {createContentLanguage} from '/components/content-language.mjs';
import {attachLocalization} from '/editors/localization.mjs';
import {attachLaboratory} from '/editors/laboratory.mjs';
import {attachItemPreview} from '/editors/items.mjs';
import {attachObjectiveEditor} from '/editors/objectives.mjs';
import {attachEventEditor} from '/editors/events.mjs';
import {attachResolutionEditor} from '/editors/resolutions.mjs';
import {attachEffectEditor} from '/editors/effects.mjs';
const el=id=>document.getElementById(id);
let config,token,current,records=[],editing=null,epoch=0,sortKey='code',ascending=true,busy=false,shared=false;
const filters=new Map();
let visibleRows=[],csvPlan=null,resolutionPayload=null,objectivePayload=null;
function status(s,error=false){el('status').textContent=s;el('status').classList.toggle('error',error);const m=el('editorStatus');m.textContent=error?s:'';m.hidden=!error||!el('editor').open;const l=el('localization').querySelector('[data-editor-status]');l.textContent=error?s:'';l.hidden=!error||!el('localization').querySelector('[data-editor]').open;}
async function api(path,method='GET',data,confirmed=false,format='json'){const options={method,headers:{'x-bb-token':token??''}};if(confirmed)options.headers['x-bb-confirm-shared']='yes';if(data!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(data);}const r=await fetch(path,options);if(r.ok&&format==='blob')return r.blob();const v=await r.json();if(!r.ok)throw Error(v.error??'Erreur');return v;}
const contentLanguage=createContentLanguage({api,select:el('contentLanguage'),status});
let openLocalization;
function closeEditor(){if(el('editor').open)el('editor').close();}
function showEditor(){el('editorStatus').hidden=true;if(!el('editor').open)el('editor').showModal();el('editor').querySelector('.dialog-body').scrollTop=0;}
function cancelEditor(){if(busy)return;epoch++;closeEditor();}
el('editor').addEventListener('cancel',e=>{e.preventDefault();cancelEditor();});el('closeEditor').onclick=cancelEditor;
function translatedName(key){return key?contentLanguage.label(key):'';}
const endpoint=(table=current)=>'/api/references/'+table;
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='secondary';b.onclick=()=>Promise.resolve().then(fn).catch(e=>status(e.message,true));return b;}
function cell(row,tag,value){const c=document.createElement(tag);c.textContent=value??'';row.append(c);return c;}
function display(v){return v===null?'':typeof v==='object'?JSON.stringify(v):String(v??'');}
const choiceLabels={daily:'Quotidien',consume:'Consommation',equip:'Équipement',match_validated:'Match validé',eq:'Égal',ne:'Différent',lt:'Inférieur',lte:'Inférieur ou égal',gt:'Supérieur',gte:'Supérieur ou égal',consumable:'Consommable',equipment:'Équipement',health_delta:'Variation de santé',health_restore:'Restauration de santé',strength_delta:'Variation de force',reputation_delta:'Variation de réputation',treasury_delta:'Variation de trésorerie',character:'Personnage',team:'Équipe',dice:'Dé',weighted:'Pondéré',fixed:'Fixe',match:'Match',best_tier:'Meilleur palier',all_tiers:'Cumul des paliers'};
const choiceLabel=v=>choiceLabels[v]??v;
function fieldDisplay(v,f,k){if(k==='name_key'&&v)return translatedName(v)+' · '+v;return f?.choices?choiceLabel(v)??'':display(v);}
function makeFilters(){
 el('filters').replaceChildren();filters.clear();
 for(const [k,f] of Object.entries(config[current].fields)){
  if(!f.choices&&!f.relation)continue;
  const select=document.createElement('select');select.setAttribute('aria-label','Filtrer : '+f.label);select.add(new Option(f.label+' : tous',''));
  const values=f.choices??[...new Set(records.map(r=>r[k]).filter(v=>v!==null&&v!==undefined))].sort();
  for(const v of values)select.add(new Option(f.choices?choiceLabel(v):v,v));
  if(f.optional)select.add(new Option('Sans '+f.label,'__none__'));
  select.onchange=()=>{filters.set(k,select.value);render();};el('filters').append(select);
 }
}
function render(){
 if(!current)return;
 const d=config[current];el('head').replaceChildren();el('rows').replaceChildren();
 const h=document.createElement('tr');
 for(const [k,label] of [['code','Code'],...Object.entries(d.fields).map(([k,f])=>[k,f.label])]){
  const th=cell(h,'th','');th.setAttribute('aria-sort',sortKey===k?(ascending?'ascending':'descending'):'none');
  const b=button(label+(sortKey===k?(ascending?' ↑':' ↓'):''),()=>{if(sortKey===k)ascending=!ascending;else{sortKey=k;ascending=true;}render();});b.className='sort';th.append(b);
 }
 cell(h,'th','Actions');el('head').append(h);
 const query=el('search').value.toLowerCase();
 const visible=records.filter(r=>Object.entries(r).some(([k,v])=>fieldDisplay(v,d.fields[k],k).toLowerCase().includes(query))&&[...filters].every(([k,v])=>!v||(v==='__none__'?r[k]===null:display(r[k])===v)));
 visible.sort((a,b)=>{const x=a[sortKey],y=b[sortKey];const cmp=x==null?(y==null?0:1):y==null?-1:typeof x==='number'&&typeof y==='number'?x-y:fieldDisplay(x,d.fields[sortKey],sortKey).localeCompare(fieldDisplay(y,d.fields[sortKey],sortKey),'fr',{numeric:true});return (ascending?cmp:-cmp)||a.code.localeCompare(b.code);});
 visibleRows=visible;
 for(const r of visible){
  const tr=document.createElement('tr');for(const k of ['code',...Object.keys(d.fields)])cell(tr,'td',fieldDisplay(r[k],d.fields[k],k));
  const actions=cell(tr,'td','');actions.append(button('Modifier',()=>edit(r)),button('Dupliquer',()=>edit({...r,sourceCode:r.code,code:''},true)),button('Supprimer',async()=>{if(busy)return;const t=current;if(confirm('Supprimer '+r.code+' ?')){await api(endpoint(t)+'/'+r.code,'DELETE');if(current===t){await load();status('Supprimé');}}}));el('rows').append(tr);
 }
 if(!visible.length){const tr=document.createElement('tr'),td=cell(tr,'td',records.length?'Aucun résultat pour ces filtres.':'Aucun enregistrement. Cliquez sur Nouveau pour commencer.');td.colSpan=Object.keys(d.fields).length+2;td.className='empty';el('rows').append(tr);}
}
async function load(){const n=++epoch,t=current;const result=await api(endpoint(t));if(n!==epoch||t!==current)return;records=result;makeFilters();render();status(records.length+' enregistrement(s)');}
async function choose(t){if(busy)return;el('localization').hidden=true;el('laboratory').hidden=true;el('referenceArea').hidden=false;closeCsv();current=t;records=[];editing=null;sortKey='code';ascending=true;closeEditor();el('dependencies').hidden=true;el('search').value='';el('title').textContent=config[t].label;makeFilters();render();for(const b of el('nav').children)b.setAttribute('aria-current',String(b.dataset.table===t));await load();}
function showDependencies(groups){
 const node=el('dependencies');node.replaceChildren();node.hidden=false;shared=groups.length>0;
 const title=document.createElement('strong');title.textContent=shared?'Donnée utilisée par d’autres contenus':'Aucune dépendance directe détectée';node.append(title);
 for(const g of groups){const p=document.createElement('p');p.textContent=g.label+' : '+g.codes.join(', ')+(g.truncated?' …':'');node.append(p);}
 if(shared){const p=document.createElement('p');p.textContent='Une modification affectera ces références. Dupliquez la donnée si vous souhaitez conserver l’original.';node.append(p);}
}
async function edit(r={},duplicate=false){
 if(busy)return;
 closeCsv();
 el('itemPreview').hidden=true;objectivePayload=null;el('objectiveEditor').hidden=true;el('eventEditor').hidden=true;el('effectPreview').hidden=true;el('resolutionEditor').hidden=true;resolutionPayload=null;
 const t=current,n=++epoch;editing=duplicate?null:r.code||null;shared=false;closeEditor();el('dependencies').hidden=true;el('editorTitle').textContent=editing?'Modifier '+editing:'Nouvel enregistrement';el('fields').replaceChildren();
 if(editing){const groups=await api(endpoint(t)+'/'+editing+'/dependencies');if(n!==epoch||t!==current)return;showDependencies(groups);}
 for(const [key,f] of Object.entries({code:{label:'Code'},...config[t].fields})){
  const label=document.createElement('label');label.textContent=f.label;let input;
  if(f.choices||f.relation){
   input=document.createElement('select');input.add(new Option(f.optional?'— Aucun —':'— Choisir —',''));
   if(f.choices)for(const x of f.choices)input.add(new Option(choiceLabel(x)+' · '+x,x));
   else{const options=await api(endpoint(f.relation));if(n!==epoch||t!==current)return;for(const x of options){const opt=new Option(x.name_key?translatedName(x.name_key)+' · '+x.code:x.code,x.code);if(x.name_key)opt.dataset.nameKey=x.name_key;input.add(opt);}}
  }else if(f.kind==='scalar'){
   const wrap=document.createElement('span');wrap.className='scalar';const type=document.createElement('select');type.setAttribute('aria-label','Type de valeur');for(const [v,l] of [['string','Texte'],['number','Nombre'],['boolean','Booléen']])type.add(new Option(l,v));
   type.value=['string','number','boolean'].includes(typeof r[key])?typeof r[key]:'string';
   input=document.createElement('input');input.name=key;input.required=true;
   const refresh=()=>{input.type=type.value==='number'?'number':'text';input.step='any';input.placeholder=type.value==='boolean'?'true / false':'';input.dataset.scalar=type.value;};
   type.onchange=()=>{input.value='';refresh();};refresh();input.value=r[key]===undefined?'':String(r[key]);wrap.append(type,input);label.append(wrap);el('fields').append(label);continue;
  }else {input=document.createElement('input');input.type=['integer','percent'].includes(f.kind)?'number':'text';if(f.kind==='percent')input.step='any';if(f.min!==undefined)input.min=f.min;if(f.max!==undefined)input.max=f.max;}
  input.name=key;input.required=!f.optional;input.value=r[key]??'';if(key==='code'){input.pattern='[a-z][a-z0-9_]{0,79}';input.title='Minuscules, chiffres et underscores ; commence par une lettre';if(editing)input.readOnly=true;}
  label.append(input);if(key==='name_key'){const hint=document.createElement('span');hint.className='hint';hint.dataset.translationHint='yes';const update=()=>{hint.textContent=translatedName(input.value);};input.addEventListener('input',update);update();label.append(hint,button('Ouvrir les traductions',async()=>{if(!input.value.trim())throw Error('Saisir une clé de traduction');if(!confirm('Ouvrir la localisation ? Les modifications non enregistrées de cette fiche seront abandonnées.'))return;await showLocalization(input.value.trim());}));}if(f.relation){const hint=document.createElement('span');hint.className='hint';hint.textContent='Référence : '+config[f.relation].label;label.append(hint);}el('fields').append(label);
 }
 if(t==='resolutions'){resolutionPayload=await attachResolutionEditor({fields:el('fields'),panel:el('resolutionEditor'),api,record:r,duplicate,active:()=>n===epoch&&t===current,status});if(n!==epoch||t!==current)return;}
 if(t==='objectives'){objectivePayload=await attachObjectiveEditor({fields:el('fields'),panel:el('objectiveEditor'),api,record:r,active:()=>n===epoch&&t===current,status});if(n!==epoch||t!==current)return;}
 showEditor();
 if(t==='events')await attachEventEditor({fields:el('fields'),panel:el('eventEditor'),api,active:()=>n===epoch&&t===current,status});
 if(t==='items'){await attachItemPreview({fields:el('fields'),panel:el('itemPreview'),api,record:r,active:()=>n===epoch&&t===current,status});if(n!==epoch||t!==current)return;}
 if(t==='effects')attachEffectEditor({form:el('form'),fields:el('fields'),panel:el('effectPreview'),api,status});
}
el('search').oninput=()=>render();el('new').onclick=()=>edit().catch(e=>status(e.message,true));el('cancel').onclick=cancelEditor;
el('form').onsubmit=async e=>{
 e.preventDefault();if(busy)return;const t=current,old=editing;
 if(old&&shared&&!confirm('Confirmer la modification de cette donnée partagée ?'))return;
 busy=true;const submit=el('form').querySelector('[type=submit]');submit.disabled=true;
 try{
  const data={};for(const input of el('fields').querySelectorAll('input[name],select[name]')){
   const f=config[t].fields[input.name];let v=input.value;
   if(f?.optional&&v==='')v=null;
   else if(f?.kind==='scalar'){if(input.dataset.scalar==='number')v=Number(v);else if(input.dataset.scalar==='boolean'){if(!['true','false'].includes(v))throw Error('Valeur booléenne : saisir true ou false.');v=v==='true';}}
   else if(['integer','percent'].includes(f?.kind))v=Number(v);
   data[input.name]=v;
  }
  if(t==='resolutions'){if(!resolutionPayload)throw Error('Éditeur non prêt');if(old&&!shared&&!confirm('Confirmer la modification de la résolution et de ses résultats ?'))return;await api('/api/mechanics/resolutions'+(old?'/'+old:''),old?'PUT':'POST',resolutionPayload(),!!old);}
  else if(t==='objectives'){if(!objectivePayload)throw Error('Éditeur non prêt');if(old&&!shared&&!confirm('Confirmer la modification de l’objectif et de ses paliers ?'))return;await api('/api/mechanics/objectives'+(old?'/'+old:''),old?'PUT':'POST',{...objectivePayload(),objective:data},!!old);}
  else await api(endpoint(t)+(old?'/'+old:''),old?'PUT':'POST',data,old&&shared);
  if(current===t){closeEditor();await load();status('Enregistré');}
 }catch(e){status(e.message,true);if(old&&current===t){try{showDependencies(await api(endpoint(t)+'/'+old+'/dependencies'));}catch{}}}
 finally{busy=false;submit.disabled=false;}
};
try{({config,token}=await api('/api/config'));for(const [t,d] of Object.entries(config)){const b=button(d.label,()=>choose(t));b.dataset.table=t;el('nav').append(b);}el('mechanicsEffects').onclick=()=>choose('effects').catch(e=>status(e.message,true));el('mechanicsResolutions').onclick=()=>choose('resolutions').catch(e=>status(e.message,true));el('mechanicsEvents').onclick=()=>choose('events').catch(e=>status(e.message,true));el('mechanicsObjectives').onclick=()=>choose('objectives').catch(e=>status(e.message,true));attachLaboratory({panel:el('laboratory'),api,status,contentLanguage});el('labOpen').onclick=()=>{if(busy)return;epoch++;el('localization').hidden=true;el('referenceArea').hidden=true;el('laboratory').hidden=false;el('title').textContent='Laboratoire commun';status('');for(const b of el('nav').children)b.setAttribute('aria-current','false');};openLocalization=attachLocalization({panel:el('localization'),api,status,onChanged:()=>contentLanguage.refresh()});el('locOpen').onclick=()=>showLocalization().catch(e=>status(e.message,true));await contentLanguage.refresh().catch(e=>status(e.message,true));await choose('sponsors');}catch(e){status(e.message,true);}

async function showLocalization(key=''){if(busy)return;epoch++;closeEditor();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=false;el('title').textContent='Localisation';status('');for(const b of el('nav').children)b.setAttribute('aria-current','false');await openLocalization(key,contentLanguage.language);}
contentLanguage.subscribe(()=>{render();const input=el('fields').querySelector('[name=name_key]');const hint=el('fields').querySelector('[data-translation-hint]');if(input&&hint)hint.textContent=translatedName(input.value);for(const opt of el('fields').querySelectorAll('option[data-name-key]'))opt.textContent=translatedName(opt.dataset.nameKey)+' · '+opt.value;});
function closeCsv(){csvPlan=null;el('csvPanel').hidden=true;el('csvConfirm').disabled=true;el('csvFile').value='';}
function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function exportServer(action){if(busy||!current)return;const t=current;const r=await fetch('/api/csv/'+t+'/'+action,{headers:{'x-bb-token':token}});if(!r.ok)throw Error('Export impossible');download(await r.text(),t+(action==='template'?'_modele':'')+'.csv');}
function guarded(fn){return ()=>Promise.resolve().then(fn).catch(e=>status(e.message,true));}
el('csvTemplate').onclick=guarded(()=>exportServer('template'));
el('csvAll').onclick=guarded(()=>exportServer('export'));
el('csvFiltered').onclick=guarded(()=>{
 if(busy||!current)return;
 const fields=config[current].fields,cols=['code',...Object.keys(fields)];
 const quote=v=>{const s=String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
 const text='\uFEFF'+[cols.join(';'),...visibleRows.map(r=>cols.map(k=>quote(fields[k]?.kind==='scalar'?JSON.stringify(r[k]):r[k])).join(';'))].join('\r\n')+'\r\n';
 download(text,current+'_filtre.csv');
});
el('csvImport').onclick=()=>{if(!busy&&current){closeCsv();el('csvFile').click();}};
el('csvCancel').onclick=()=>{if(!busy)closeCsv();};
el('csvFile').onchange=guarded(async()=>{
 const file=el('csvFile').files[0];if(!file||busy)return;
 if(file.size>512000)throw Error('CSV trop volumineux (500 Ko maximum)');
 const t=current;busy=true;
 try{
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  const plan=await api('/api/csv/'+t+'/preview','POST',{text});
  csvPlan={table:t,text,fingerprint:plan.fingerprint};
  closeEditor();el('csvPanel').hidden=false;el('csvRows').replaceChildren();
  const labels={add:'Ajout',update:'Modification',unchanged:'Inchangé',error:'Erreur'};
  el('csvSummary').textContent=Object.entries(plan.counts).map(([k,v])=>labels[k]+' : '+v).join(' · ');
  for(const entry of plan.entries){const tr=document.createElement('tr');tr.dataset.action=entry.action;cell(tr,'td',entry.line);cell(tr,'td',entry.code);cell(tr,'td',labels[entry.action]);cell(tr,'td',[entry.error,...entry.warnings,entry.action==='update'?'Avant : '+JSON.stringify(entry.before)+' → Après : '+JSON.stringify(entry.input):entry.action==='add'?JSON.stringify(entry.input):''].filter(Boolean).join(' · '));el('csvRows').append(tr);}
  el('csvConfirm').disabled=plan.counts.error>0||plan.counts.add+plan.counts.update===0;
 }finally{busy=false;el('csvFile').value='';}
});
el('csvConfirm').onclick=guarded(async()=>{
 if(busy||!csvPlan||csvPlan.table!==current)return;
 if(!confirm('Appliquer toutes les modifications affichées, y compris les données partagées ?'))return;
 const plan=csvPlan;busy=true;el('csvConfirm').disabled=true;
 try{const counts=await api('/api/csv/'+plan.table+'/confirm','POST',{text:plan.text,fingerprint:plan.fingerprint});closeCsv();await load();status('Import terminé : '+counts.add+' ajout(s), '+counts.update+' modification(s).');}
 catch(e){closeCsv();throw e;}finally{busy=false;}
});
