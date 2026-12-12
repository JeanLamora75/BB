import {publishCsvDownload} from '../components/csv-download.mjs';
export function attachLocalization({panel,api,status,onChanged=async()=>{}}){
 const q=k=>panel.querySelector('[data-'+k+']'),make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 let data,busy=false,csvText=null,csvPlan=null;
 const dialog=q('editor');const closeEditor=()=>{if(dialog.open)dialog.close();};const showEditor=()=>{q('editor-status').hidden=true;if(!dialog.open){dialog.showModal();dialog.querySelector('.dialog-body').scrollTop=0;}};
 const cancelEditor=()=>{if(!busy&&permitDiscard()){previewSerial++;closeEditor();}};dialog.addEventListener('cancel',e=>{e.preventDefault();cancelEditor();});q('close-editor').onclick=cancelEditor;
 const valueText=v=>v==null?'':typeof v==='string'?v:Object.entries(v).map(([k,t])=>k+': '+t).join('\n');
 let visibleRows=[],editBaseline='',previewSerial=0;
 const signature=()=>JSON.stringify([q('key').value,q('edit-language').value,q('type').value,current()]);
 const dirty=()=>dialog.open&&signature()!==editBaseline;
 const permitDiscard=()=>!dirty()||confirm('Abandonner les modifications non enregistrées de cette traduction ?');
 const referenceLanguage=lang=>lang===data.config.defaultLanguage?(data.config.languages.find(l=>l.code!==lang)?.code??lang):data.config.defaultLanguage;
 function render(){
  const lang=q('language').value,domain=q('domain').value,term=q('search').value.toLowerCase(),rows=q('rows');rows.replaceChildren();
  q('invalid').textContent=(data.invalidKeys??[]).map(r=>r.domain+'/'+r.code+' : clé hors domaine ou invalide '+r.name_key).join(' · ');
  const coverage=q('coverage');coverage.replaceChildren();
  for(const entry of data.coverage){const box=make('section');const percent=entry.total?Math.round(entry.present/entry.total*100):null;box.append(make('strong',entry.language.toUpperCase()),make('span',entry.present+'/'+entry.total+' · '+(percent===null?'N/A':percent+' %')));if(percent!==null){const meter=make('progress');meter.max=entry.total;meter.value=entry.present;meter.setAttribute('aria-label','Couverture '+entry.language.toUpperCase());box.append(meter);}coverage.append(box);}
  const languages=[data.config.defaultLanguage,...(lang===data.config.defaultLanguage?data.config.languages.filter(l=>l.code!==lang).slice(0,1).map(l=>l.code):[lang])];
  const heading=q('rows').closest('table').querySelector('thead tr');heading.replaceChildren(make('th','Clé / domaine'),...languages.map(l=>make('th',data.config.languages.find(x=>x.code===l)?.label??l)),make('th','Action'));
  visibleRows=data.rows.filter(row=>!(domain&&row.domain!==domain||q('missing').checked&&row.values[lang]!==null||term&&!([row.key,...Object.values(row.values).map(valueText)].join(' ').toLowerCase().includes(term))));
  for(const row of visibleRows){const tr=make('tr'),key=make('td');key.append(make('strong',row.key),make('small',row.domain));tr.append(key);
   for(const language of languages){const td=make('td'),value=row.values[language],fallback=row.values[data.config.defaultLanguage];td.append(make('span',value===null?'Manquant': 'Présent'));td.dataset.presence=value===null?'missing':'present';if(value!==null)td.append(make('div',valueText(value)));else if(fallback!==null&&language!==data.config.defaultLanguage){td.append(make('small','Repli '+data.config.defaultLanguage.toUpperCase()+' · non traduit'),make('div',valueText(fallback)));}tr.append(td);}
   const td=make('td');for(const language of languages){const button=make('button','Modifier '+language.toUpperCase());button.className='secondary';button.onclick=()=>edit(row.key,language);td.append(button);}tr.append(td);rows.append(tr);}
  q('visible-count').textContent=visibleRows.length+' clé(s) · '+visibleRows.filter(r=>r.values[lang]===null).length+' manquante(s) en '+lang.toUpperCase();
  q('next-missing').disabled=!visibleRows.some(r=>r.values[lang]===null);
 }
 function current(){const v=[...q('values').querySelectorAll('textarea')];return q('type').value==='text'?v[0].value:Object.fromEntries(v.filter(x=>x.value.trim()).map(x=>[x.dataset.category,x.value]));}
 function parameters(){
  previewSerial++;q('result').textContent='';const area=q('params'),old=Object.fromEntries([...area.querySelectorAll('input')].map(e=>[e.name,e.value]));area.replaceChildren();const v=current();
  const keys=[...new Set([...(typeof v==='string'?v:Object.values(v).join(' ')).matchAll(/\{([a-z][a-z0-9_]*)\}/g)].map(m=>m[1]))];
  const ref=data?.rows.find(r=>r.key===q('key').value)?.values[referenceLanguage(q('edit-language').value)];const refKeys=[...new Set([...valueText(ref).matchAll(/\{([a-z][a-z0-9_]*)\}/g)].map(m=>m[1]))];q('parameter-warning').textContent=ref!=null&&JSON.stringify([...keys].sort())!==JSON.stringify(refKeys.sort())?'Paramètres différents entre les langues (vérification indicative).':'';
  for(const name of keys){const label=make('label',name),input=make('input');input.name=name;input.value=old[name]??(name==='count'?'2':'');input.type=name==='count'?'number':'text';input.oninput=()=>{previewSerial++;q('result').textContent='';};label.append(input);area.append(label);}
 }
 function fields(v){const area=q('values');area.replaceChildren();const plural=q('type').value==='plural';
  for(const cat of plural?['zero','one','two','few','many','other']:['text']){const label=make('label',cat==='text'?'Traduction':cat+(cat==='other'?' (obligatoire)':'')),input=make('textarea');input.dataset.category=cat;input.value=plural?(v&&typeof v==='object'?v[cat]??'':''):(typeof v==='string'?v:'');input.oninput=parameters;label.append(input);area.append(label);}parameters();
 }
 function edit(key,lang){if(busy||!permitDiscard())return;q('key').value=key;q('key').readOnly=!!key;q('edit-language').value=lang;const row=data.rows.find(r=>r.key===key),v=row?.values[lang]??null,ref=row?.values[data.config.defaultLanguage]??null;q('type').value=(v??ref)!==null&&typeof(v??ref)==='object'?'plural':'text';fields(v);const other=referenceLanguage(lang);q('reference-title').textContent=(data.config.languages.find(l=>l.code===other)?.label??other)+' · traduction enregistrée';q('reference-text').textContent=row?.values[other]==null?'Traduction manquante':valueText(row.values[other]);q('delete').disabled=v===null;editBaseline=signature();showEditor();q('result').textContent='';}
 async function refresh(){if(busy)return;busy=true;try{data=await api('/api/localization/business');const domain=q('domain').value,lang=q('language').value;q('domain').replaceChildren(new Option('Tous les domaines',''),...data.config.domains.map(d=>new Option(d,d)));for(const k of ['language','edit-language'])q(k).replaceChildren(...data.config.languages.map(l=>new Option(l.label,l.code)));q('domain').value=domain;q('language').value=lang||data.config.defaultLanguage;closeEditor();closeCsv();render();}finally{busy=false;}}
 async function perform(operation){if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{const p={key:q('key').value,language:q('edit-language').value,value:current(),revision:data.revision};if(operation==='preview'){const params=Object.fromEntries([...q('params').querySelectorAll('input')].map(e=>[e.name,e.name==='count'?Number(e.value):e.value]));const ticket=++previewSerial;const v=await api('/api/localization/preview','POST',{...p,params});if(ticket===previewSerial&&dialog.open)q('result').textContent=v.text+' · '+(v.source??'clé');}else{await api('/api/localization','POST',{...p,operation});data=await api('/api/localization/business');closeEditor();render();await onChanged();status('Fichier JSON enregistré localement.');}}
  catch(e){status(e.message,true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);q('next-missing').disabled=!visibleRows.some(r=>r.values[q('language').value]===null);const row=data?.rows.find(r=>r.key===q('key').value);q('delete').disabled=!row||row.values[q('edit-language').value]===null;}
 }
 for(const k of ['search','domain','language','missing'])q(k).oninput=()=>{if(data)render();};q('next-missing').onclick=()=>{const lang=q('language').value;const next=visibleRows.find(r=>r.values[lang]===null);if(next)edit(next.key,lang);};q('new').onclick=()=>edit('',q('language').value);q('edit-language').onchange=()=>{const next=q('edit-language').value;const old=JSON.parse(editBaseline)[1];q('edit-language').value=old;edit(q('key').value,next);};q('type').onchange=()=>{const next=q('type').value,old=q('values').querySelector('[data-category=text]')?'text':'plural';q('type').value=old;if(confirm('Changer le type et remplacer le contenu de ce brouillon ?')){q('type').value=next;fields(null);}};q('cancel').onclick=cancelEditor;q('reload').onclick=()=>refresh().catch(e=>status(e.message,true));q('save').onclick=()=>perform('set');q('preview').onclick=()=>perform('preview');q('delete').onclick=()=>{if(confirm('Supprimer explicitement cette traduction ?'))perform('delete');}; 
 function closeCsv(){csvText=null;csvPlan=null;q('csv-panel').hidden=true;q('csv-confirm').disabled=true;}
 async function download(action){
  if(busy)return;
  try{status('Préparation du CSV…');const domain=q('domain').value;
   const blob=await api('/api/localization/csv/'+action+(domain?'?domain='+encodeURIComponent(domain):''),'GET',undefined,false,'blob');
   const name='translations'+(domain?'_'+domain:'')+(action==='template'?'_modele':'')+'.csv';
   publishCsvDownload(blob,name,q('csv-download'));status('CSV prêt : '+name+' — lien de téléchargement disponible.');
  }catch(e){status(e.message,true);}
 }
 q('csv-template').onclick=()=>download('template');q('csv-export').onclick=()=>download('export');
 q('csv-import').onclick=()=>{if(!busy){q('csv-file').value='';q('csv-file').click();}};
 q('csv-file').onchange=async()=>{
  if(busy)return;const file=q('csv-file').files[0];if(!file)return;
  busy=true;closeCsv();try{
   if(file.size>512000)throw Error('500 Ko maximum');
   csvText=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   csvPlan=await api('/api/localization/csv/preview','POST',{text:csvText});
   closeEditor();q('csv-panel').hidden=false;
   const c=csvPlan.counts;q('csv-summary').textContent=c.add+' ajouts · '+c.update+' modifications · '+c.unchanged+' inchangés · '+c.error+' erreurs';
   const rows=q('csv-rows');rows.replaceChildren();
   for(const e of csvPlan.entries){const tr=make('tr');tr.append(make('td',String(e.line??'—')),make('td',e.key),make('td',e.action),make('td',[e.error,...e.cells.map(x=>x.language+': '+(x.before??'∅')+' → '+x.after),...e.warnings].filter(Boolean).join('\n')));rows.append(tr);}
   q('csv-confirm').disabled=!!c.error||!(c.add+c.update);
  }catch(e){closeCsv();status(e.message,true);}finally{busy=false;}
 };
 q('csv-cancel').onclick=()=>{if(!busy)closeCsv();};
 q('csv-confirm').onclick=async()=>{
  if(busy||!csvPlan||csvPlan.counts.error||!confirm('Enregistrer les modifications dans les fichiers JSON locaux ?'))return;
  busy=true;q('csv-confirm').disabled=true;
  try{await api('/api/localization/csv/confirm','POST',{text:csvText,fingerprint:csvPlan.fingerprint});closeCsv();await onChanged();status('Import enregistré localement.');}
  catch(e){status(e.message,true);closeCsv();}finally{busy=false;}
  await refresh().catch(e=>status(e.message,true));
 };
 return async (key='',language='')=>{await refresh();if(language&&data.config.languages.some(l=>l.code===language)){q('language').value=language;render();}if(key){q('search').value=key;q('domain').value='';q('missing').checked=false;render();edit(key,q('language').value);}};
}
