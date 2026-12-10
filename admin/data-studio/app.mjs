const el=id=>document.getElementById(id);
let config,token,current,records=[],editing=null,epoch=0;
function status(s,error=false){el('status').textContent=s;el('status').classList.toggle('error',error);}
async function api(path,method='GET',data){const options={method,headers:{'x-bb-token':token??''}};if(data!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(data);}const r=await fetch(path,options);const v=await r.json();if(!r.ok)throw Error(v.error??'Erreur');return v;}
const endpoint=(table=current)=>'/api/references/'+table;
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='secondary';b.onclick=()=>Promise.resolve(fn()).catch(e=>status(e.message,true));return b;}
function cell(row,tag,value){const c=document.createElement(tag);c.textContent=value??'';row.append(c);return c;}
function display(v){return v===null?'':typeof v==='object'?JSON.stringify(v):String(v??'');}
function render(){
 const d=config[current];el('head').replaceChildren();el('rows').replaceChildren();
 const h=document.createElement('tr');for(const s of ['Code',...Object.values(d.fields).map(f=>f.label),'Actions'])cell(h,'th',s);el('head').append(h);
 const query=el('search').value.toLowerCase();
 for(const r of records.filter(r=>Object.values(r).some(v=>display(v).toLowerCase().includes(query)))){
  const tr=document.createElement('tr');for(const k of ['code',...Object.keys(d.fields)])cell(tr,'td',display(r[k]));
  const actions=cell(tr,'td','');actions.append(button('Modifier',()=>edit(r)),button('Dupliquer',()=>edit({...r,code:''},true)),button('Supprimer',async()=>{if(confirm('Supprimer '+r.code+' ?')){await api(endpoint()+'/'+r.code,'DELETE');await load();status('Supprimé');}}));el('rows').append(tr);
 }
}
async function load(){const n=++epoch,t=current;const result=await api(endpoint(t));if(n!==epoch||t!==current)return;records=result;render();status(records.length+' enregistrement(s)');}
async function choose(t){current=t;editing=null;el('editor').hidden=true;el('search').value='';el('title').textContent=config[t].label;for(const b of el('nav').children)b.setAttribute('aria-current',String(b.dataset.table===t));await load();}
async function edit(r={},duplicate=false){
 const t=current,n=++epoch;editing=duplicate?null:r.code||null;el('editor').hidden=true;el('editorTitle').textContent=editing?'Modifier '+editing:'Nouvel enregistrement';el('fields').replaceChildren();
 for(const [key,f] of Object.entries({code:{label:'Code'},...config[t].fields})){
  const label=document.createElement('label');label.textContent=f.label;let input;
  if(f.choices||f.relation){input=document.createElement('select');input.add(new Option('— Choisir —',''));const options=f.choices??(await api(endpoint(f.relation))).map(x=>x.code);if(n!==epoch||t!==current)return;for(const x of options)input.add(new Option(x,x));}
  else {input=document.createElement('input');input.type=['integer','percent'].includes(f.kind)?'number':'text';if(f.kind==='percent')input.step='any';if(f.min!==undefined)input.min=f.min;if(f.max!==undefined)input.max=f.max;if(f.kind==='scalar')input.placeholder='Valeur JSON simple : true, 12, "texte"';}
  input.name=key;input.required=!f.optional;input.value=f.kind==='scalar'&&r[key]!==undefined?JSON.stringify(r[key]):r[key]??'';if(key==='code'&&editing)input.readOnly=true;label.append(input);el('fields').append(label);
 }
 el('editor').hidden=false;
}
el('search').oninput=()=>render();el('new').onclick=()=>edit().catch(e=>status(e.message,true));el('cancel').onclick=()=>{epoch++;el('editor').hidden=true;};
el('form').onsubmit=async e=>{e.preventDefault();const t=current,old=editing;try{const data={};for(const input of el('fields').querySelectorAll('input,select')){const f=config[t].fields[input.name];let v=input.value;if(f?.optional&&v==='')v=null;else if(f?.kind==='scalar')v=JSON.parse(v);else if(['integer','percent'].includes(f?.kind))v=Number(v);data[input.name]=v;}await api(endpoint(t)+(old?'/'+old:''),old?'PUT':'POST',data);if(current===t){el('editor').hidden=true;await load();status('Enregistré');}}catch(e){status(e.message,true);}};
try{({config,token}=await api('/api/config'));for(const [t,d] of Object.entries(config)){const b=button(d.label,()=>choose(t));b.dataset.table=t;el('nav').append(b);}await choose('sponsors');}catch(e){status(e.message,true);}
