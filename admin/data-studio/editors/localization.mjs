export function attachLocalization({panel,api,status,onChanged=async()=>{}}){
 const q=k=>panel.querySelector('[data-'+k+']'),make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 let data,busy=false,csvText=null,csvPlan=null;
 const dialog=q('editor');const closeEditor=()=>{if(dialog.open)dialog.close();};const showEditor=()=>{q('editor-status').hidden=true;if(!dialog.open){dialog.showModal();dialog.querySelector('.dialog-body').scrollTop=0;}};
 const cancelEditor=()=>{if(!busy)closeEditor();};dialog.addEventListener('cancel',e=>{e.preventDefault();cancelEditor();});q('close-editor').onclick=cancelEditor;
 const valueText=v=>v==null?'':typeof v==='string'?v:Object.entries(v).map(([k,t])=>k+': '+t).join('\n');
 function render(){
  const lang=q('language').value,domain=q('domain').value,term=q('search').value.toLowerCase(),rows=q('rows');rows.replaceChildren();
  q('invalid').textContent=(data.invalidKeys??[]).map(r=>r.domain+'/'+r.code+' : clé hors domaine ou invalide '+r.name_key).join(' · ');q('coverage').textContent=data.coverage.map(c=>c.language.toUpperCase()+' : '+c.present+'/'+c.total+' ('+(c.total?Math.round(c.present/c.total*100):0)+' %)').join(' · ');
  for(const row of data.rows){const v=row.values[lang];if(domain&&row.domain!==domain||q('missing').checked&&v!==null||term&&!([row.key,...Object.values(row.values).map(valueText)].join(' ').toLowerCase().includes(term)))continue;
   const tr=make('tr'),b=make('button','Modifier'),td=make('td');b.onclick=()=>edit(row.key,lang);td.append(b);tr.append(make('td',row.key),make('td',valueText(v??row.values[data.config.defaultLanguage])),make('td',v===null?'Manquant'+(row.values[data.config.defaultLanguage]!==null?' · repli EN':''):'Présent'),td);rows.append(tr);}
 }
 function current(){const v=[...q('values').querySelectorAll('textarea')];return q('type').value==='text'?v[0].value:Object.fromEntries(v.filter(x=>x.value.trim()).map(x=>[x.dataset.category,x.value]));}
 function parameters(){const area=q('params'),old=Object.fromEntries([...area.querySelectorAll('input')].map(e=>[e.name,e.value]));area.replaceChildren();const v=current();
  const keys=[...new Set([...(typeof v==='string'?v:Object.values(v).join(' ')).matchAll(/\{([a-z][a-z0-9_]*)\}/g)].map(m=>m[1]))];
  for(const name of keys){const label=make('label',name),input=make('input');input.name=name;input.value=old[name]??(name==='count'?'2':'');input.type=name==='count'?'number':'text';label.append(input);area.append(label);}
 }
 function fields(v){const area=q('values');area.replaceChildren();const plural=q('type').value==='plural';
  for(const cat of plural?['zero','one','two','few','many','other']:['text']){const label=make('label',cat==='text'?'Traduction':cat+(cat==='other'?' (obligatoire)':'')),input=make('textarea');input.dataset.category=cat;input.value=plural?(v&&typeof v==='object'?v[cat]??'':''):(typeof v==='string'?v:'');input.oninput=parameters;label.append(input);area.append(label);}parameters();
 }
 function edit(key,lang){if(busy)return;q('key').value=key;q('key').readOnly=!!key;q('edit-language').value=lang;const row=data.rows.find(r=>r.key===key),v=row?.values[lang]??null,ref=row?.values[data.config.defaultLanguage]??null;q('type').value=(v??ref)!==null&&typeof(v??ref)==='object'?'plural':'text';fields(v);q('delete').disabled=v===null;showEditor();q('result').textContent='';}
 async function refresh(){if(busy)return;busy=true;try{data=await api('/api/localization/business');const domain=q('domain').value,lang=q('language').value;q('domain').replaceChildren(new Option('Tous les domaines',''),...data.config.domains.map(d=>new Option(d,d)));for(const k of ['language','edit-language'])q(k).replaceChildren(...data.config.languages.map(l=>new Option(l.label,l.code)));q('domain').value=domain;q('language').value=lang||data.config.defaultLanguage;closeEditor();closeCsv();render();}finally{busy=false;}}
 async function perform(operation){if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{const p={key:q('key').value,language:q('edit-language').value,value:current(),revision:data.revision};if(operation==='preview'){const params=Object.fromEntries([...q('params').querySelectorAll('input')].map(e=>[e.name,e.name==='count'?Number(e.value):e.value]));const v=await api('/api/localization/preview','POST',{...p,params});q('result').textContent=v.text+' · '+(v.source??'clé');}else{await api('/api/localization','POST',{...p,operation});data=await api('/api/localization/business');closeEditor();render();await onChanged();status('Fichier JSON enregistré localement.');}}
  catch(e){status(e.message,true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);const row=data?.rows.find(r=>r.key===q('key').value);q('delete').disabled=!row||row.values[q('edit-language').value]===null;}
 }
 for(const k of ['search','domain','language','missing'])q(k).oninput=()=>{if(data)render();};q('new').onclick=()=>edit('',q('language').value);q('edit-language').onchange=()=>edit(q('key').value,q('edit-language').value);q('type').onchange=()=>fields(null);q('cancel').onclick=cancelEditor;q('reload').onclick=()=>refresh().catch(e=>status(e.message,true));q('save').onclick=()=>perform('set');q('preview').onclick=()=>perform('preview');q('delete').onclick=()=>{if(confirm('Supprimer explicitement cette traduction ?'))perform('delete');}; 
 function closeCsv(){csvText=null;csvPlan=null;q('csv-panel').hidden=true;q('csv-confirm').disabled=true;}
 async function download(action){
  if(busy)return;
  try{const domain=q('domain').value,blob=await api('/api/localization/csv/'+action+(domain?'?domain='+encodeURIComponent(domain):''),'GET',undefined,false,'blob');
   const url=URL.createObjectURL(blob),link=make('a');link.href=url;link.download=action==='template'?'translations-template.csv':'translations.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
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
