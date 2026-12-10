export function attachLocalization({panel,api,status}){
 const q=k=>panel.querySelector('[data-'+k+']'),make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 let data,busy=false;
 const valueText=v=>v==null?'':typeof v==='string'?v:Object.entries(v).map(([k,t])=>k+': '+t).join('\n');
 function render(){
  const lang=q('language').value,domain=q('domain').value,term=q('search').value.toLowerCase(),rows=q('rows');rows.replaceChildren();
  q('coverage').textContent=data.coverage.map(c=>c.language.toUpperCase()+' : '+c.present+'/'+c.total+' ('+(c.total?Math.round(c.present/c.total*100):0)+' %)').join(' · ');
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
 function edit(key,lang){if(busy)return;q('key').value=key;q('key').readOnly=!!key;q('edit-language').value=lang;const row=data.rows.find(r=>r.key===key),v=row?.values[lang]??null,ref=row?.values[data.config.defaultLanguage]??null;q('type').value=(v??ref)!==null&&typeof(v??ref)==='object'?'plural':'text';fields(v);q('delete').disabled=v===null;q('editor').hidden=false;q('result').textContent='';}
 async function refresh(){if(busy)return;busy=true;try{data=await api('/api/localization');const domain=q('domain').value,lang=q('language').value;q('domain').replaceChildren(new Option('Tous les domaines',''),...data.config.domains.map(d=>new Option(d,d)));for(const k of ['language','edit-language'])q(k).replaceChildren(...data.config.languages.map(l=>new Option(l.label,l.code)));q('domain').value=domain;q('language').value=lang||data.config.defaultLanguage;q('editor').hidden=true;render();}finally{busy=false;}}
 async function perform(operation){if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{const p={key:q('key').value,language:q('edit-language').value,value:current(),revision:data.revision};if(operation==='preview'){const params=Object.fromEntries([...q('params').querySelectorAll('input')].map(e=>[e.name,e.name==='count'?Number(e.value):e.value]));const v=await api('/api/localization/preview','POST',{...p,params});q('result').textContent=v.text+' · '+(v.source??'clé');}else{data=await api('/api/localization','POST',{...p,operation});q('editor').hidden=true;render();status('Fichier JSON enregistré localement.');}}
  catch(e){status(e.message,true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);const row=data?.rows.find(r=>r.key===q('key').value);q('delete').disabled=!row||row.values[q('edit-language').value]===null;}
 }
 for(const k of ['search','domain','language','missing'])q(k).oninput=()=>{if(data)render();};q('new').onclick=()=>edit('',q('language').value);q('edit-language').onchange=()=>edit(q('key').value,q('edit-language').value);q('type').onchange=()=>fields(null);q('cancel').onclick=()=>{if(!busy)q('editor').hidden=true;};q('reload').onclick=()=>refresh().catch(e=>status(e.message,true));q('save').onclick=()=>perform('set');q('preview').onclick=()=>perform('preview');q('delete').onclick=()=>{if(confirm('Supprimer explicitement cette traduction ?'))perform('delete');};return refresh;
}
