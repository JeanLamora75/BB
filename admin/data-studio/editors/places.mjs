const copy=value=>JSON.parse(JSON.stringify(value));
export function copyTemplate(draft,template){
 if(draft.place_type_code!==template.place_type_code)throw Error('place_ui.errors.template');
 return {...draft,template_code:template.code,parameters:copy(template.parameters),items:copy(template.items),events:copy(template.events)};
}
export function attachPlaces({panel,api,contentLanguage,status,openTranslations,allowedRow=()=>true}){
 let catalog,kind,draft,existing,serial=0,busy=false,search='',typeFilter='',selectedTemplate=null,baseline='';
 const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined){n.textContent=text;n.dir='auto';}return n;};
 const tr=key=>contentLanguage.label(key),ui=k=>tr('place_ui.'+k),param=k=>tr('place_parameters.'+k);
 const business=r=>r?tr(r.name_key):'';
 const idOf=r=>r.code??r.id;
 const lookup=id=>catalog.types.find(t=>t.code===id);
 const field=(root,label,input)=>{const l=node('label',label);l.append(input);root.append(l);return input;};
 const report=e=>status(e.message.startsWith('place_ui.')?tr(e.message):e.message,true);
 const button=(label,fn)=>{const b=node('button',label);b.type='button';b.className='secondary';b.onclick=async()=>{if(busy)return;try{await fn();}catch(e){report(e);}};return b;};
 const options=(choices,value,empty=false)=>{const s=node('select');if(empty)s.add(new Option(ui('none'),''));for(const [v,label] of choices)s.add(new Option(label,v));s.value=value??'';return s;};
 const textInput=(v,change)=>{const n=node('input');n.value=v??'';n.oninput=()=>change(n.value);return n;};
 const number=(v,change,min=0,integer=true)=>{const n=node('input');n.type='number';n.step=integer?'1':'any';n.min=String(min);n.value=v??'';n.oninput=()=>change(n.value===''?null:Number(n.value));return n;};
 const check=(v,change)=>{const n=node('input');n.type='checkbox';n.checked=!!v;n.onchange=()=>change(n.checked);return n;};
 const defaults=t=>Object.fromEntries(Object.entries(t.parameter_schema).map(([k,s])=>[k,copy(s.default)]));
 const visible=rows=>rows.filter(r=>allowedRow({code:idOf(r)})||draft&&idOf(r)===idOf(draft));
 const choiceRows=(rows,current)=>rows.filter(r=>allowedRow({code:idOf(r)})||idOf(r)===current).map(r=>[idOf(r),business(r)+' · '+idOf(r)]);
 const editKey=(d,field)=>kind+'.'+idOf(d)+'.'+field;
 const route=(k,id)=>'/api/places/'+k+(id?'/'+encodeURIComponent(id):'');
 function permittedDiscard(){return !draft||JSON.stringify(draft)===baseline||confirm(ui('confirm_leave'));}
 function leave(){if(busy||!permittedDiscard())return false;serial++;draft=null;panel.hidden=true;panel.replaceChildren();return true;}
 async function reload(){const ticket=++serial,c=await api('/api/places/catalog');if(ticket!==serial||panel.hidden)return false;catalog=c;return true;}
 async function open(next){kind=next;draft=null;existing=null;search='';typeFilter='';selectedTemplate=null;baseline='';if(await reload())renderList();}
 function listRows(){return kind==='place_types'?catalog.types:kind==='place_templates'?catalog.templates:catalog.places;}
 function renderList(){
  if(panel.hidden||!catalog)return;
  panel.replaceChildren();
  const bar=node('div');bar.className='toolbar';
  const query=textInput(search,v=>{search=v;renderRows();});query.type='search';query.placeholder=ui('search');bar.append(query);
  if(kind!=='place_types'){
   const filter=options(catalog.types.map(r=>[r.code,business(r)]),typeFilter,true);filter.options[0].textContent=ui('all');filter.onchange=()=>{typeFilter=filter.value;renderRows();};bar.append(filter,button(ui('new'),()=>start()));
  }
  panel.append(bar);
  const wrap=node('div');wrap.className='table-wrap';const table=node('table'),head=node('thead'),row=node('tr'),body=node('tbody');
  for(const name of [ui('name'),ui('code'),ui('type'),...(kind==='places'?[ui('destination')]:[]),ui('edit')])row.append(node('th',name));head.append(row);table.append(head,body);wrap.append(table);panel.append(wrap);
  function renderRows(){
   body.replaceChildren();
   const q=search.toLocaleLowerCase();
   for(const r of visible(listRows()).filter(r=>(!typeFilter||r.place_type_code===typeFilter)&&[idOf(r),business(r)].join(' ').toLocaleLowerCase().includes(q))){
    const line=node('tr');line.append(node('td',business(r)),node('td',idOf(r)),node('td',kind==='place_types'?r.family:business(lookup(r.place_type_code))));
    if(kind==='places'){const d=catalog.destinations.find(x=>x.id===r.destination_id);line.append(node('td',d?business(d)+' · '+d.american_name:r.destination_id));}
    const a=node('td');a.append(button(kind==='place_types'?ui('parameters'):ui('edit'),()=>start(r)));line.append(a);body.append(line);
   }
   if(!body.children.length){const line=node('tr'),c=node('td',ui('no_records'));c.colSpan=kind==='places'?5:4;line.append(c);body.append(line);}
  }
  renderRows();
 }
 async function start(record){
  if(kind==='place_types'){
   panel.replaceChildren(node('h2',business(record)));
   const list=node('dl');
   for(const k of Object.keys(record.parameter_schema))list.append(node('dt',param('fields.'+k)),node('dd',record.parameter_schema[k].kind));
   panel.append(list,button(ui('translate'),()=>openTranslations(record.name_key)),button(ui('cancel'),renderList));return;
  }
  existing=record?idOf(record):null;
  if(record){const n=++serial;const data=await api(route(kind,existing));if(n!==serial||panel.hidden)return;draft=data;}
  else{const type=lookup(typeFilter)||catalog.types[0];draft={code:'',place_type_code:type.code,destination_id:'',template_code:null,description_key:null,illustration_file:null,parameters:defaults(type),items:[],events:[]};}
  selectedTemplate=draft.template_code??null;baseline=JSON.stringify(draft);renderForm();
 }
 function renderForm(){
  if(!draft||panel.hidden)return;
  panel.replaceChildren(node('h2',existing?ui('edit'):ui('new')));
  const form=node('form');form.onsubmit=async e=>{e.preventDefault();await save();};
  const identity=node('section');form.append(identity);
  const idInput=field(identity,ui('code'),textInput(idOf(draft),v=>{draft.code=v;}));idInput.required=true;idInput.pattern='[a-z][a-z0-9_]{0,79}';idInput.readOnly=!!existing;
  const type=lookup(draft.place_type_code),typeInput=field(identity,ui('type'),options(catalog.types.map(t=>[t.code,business(t)]),type.code));typeInput.disabled=!!existing;
  typeInput.onchange=()=>{if(!confirm(ui('confirm_apply'))){typeInput.value=type.code;return;}draft.place_type_code=typeInput.value;draft.parameters=defaults(lookup(typeInput.value));draft.template_code=null;selectedTemplate=null;draft.items=[];draft.events=[];renderForm();};
  if(kind==='places'){
   const destination=field(identity,ui('destination'),options(catalog.destinations.map(d=>[d.id,business(d)+' · '+d.american_name+' · '+d.id]),draft.destination_id,true));destination.required=true;destination.onchange=()=>{draft.destination_id=destination.value;};
   const tpl=field(identity,ui('template'),options(choiceRows(catalog.templates.filter(t=>t.place_type_code===type.code),selectedTemplate),selectedTemplate,true));
   tpl.onchange=()=>{selectedTemplate=tpl.value||null;if(!selectedTemplate)draft.template_code=null;};
   identity.append(button(ui('apply'),async()=>{
    if(!tpl.value)return;if(!confirm(ui('confirm_apply')))return;
    const n=++serial,t=await api(route('place_templates',tpl.value));if(n!==serial||!draft||panel.hidden)return;
    draft=copyTemplate(draft,t);selectedTemplate=draft.template_code;renderForm();
   }));
   const file=field(identity,ui('illustration'),textInput(draft.illustration_file,v=>{draft.illustration_file=v||null;}));file.maxLength=200;
  }
  if(existing){identity.append(node('p',ui('name')+' : '+tr(editKey(draft,'name'))),button(ui('translate')+' · '+ui('name'),()=>openTranslations(editKey(draft,'name'))));}
  field(identity,ui('description_enabled'),check(draft.description_key!==null,v=>{draft.description_key=v?'enabled':null;renderForm();}));
  if(existing&&draft.description_key!==null)identity.append(button(ui('translate')+' · '+ui('description'),()=>openTranslations(editKey(draft,'description'))));
  const parameters=node('section');parameters.append(node('h3',ui('parameters')));form.append(parameters);
  for(const [k,s] of Object.entries(type.parameter_schema)){
   const value=draft.parameters[k],change=v=>{draft.parameters[k]=v;};
   if(s.kind==='choice'){
    const ns=k==='pitch_type'?'pitch':'environment';const input=field(parameters,param('fields.'+k),options(s.choices.map(v=>[v,param(ns+'.'+v)]),value));input.onchange=()=>change(input.value);
    if(k==='pitch_type'){const modifier=node('p');const show=()=>{const m=catalog.pitchModifiers[input.value];modifier.textContent=(m?param('roll.'+m.roll)+' '+(m.delta>0?'+':'')+m.delta:ui('none'))+' · '+ui('pending_pitch');};input.onchange=()=>{change(input.value);show();};show();parameters.append(modifier);}
   }else if(s.kind==='integer'||s.kind==='number'){
    const input=field(parameters,param('fields.'+k),number(value,change,s.min,s.kind==='integer'));input.required=!s.optional;
   }else if(s.kind==='code'){
    field(parameters,param('fields.'+k),textInput(value,v=>change(v||null)));if(existing&&value)parameters.append(button(ui('translate')+' · '+param('fields.'+k),()=>openTranslations('place_parameters.shop_categories.'+value)));
   }else if(s.kind==='services'){
    for(const service of s.choices){
     const active=Object.hasOwn(value,service),wrap=node('div'),c=check(active,v=>{if(v)value[service]=0;else delete value[service];renderForm();});
     field(wrap,param('services.'+service),c);const n=number(value[service],v=>{value[service]=v;});n.disabled=!active;n.required=active;wrap.append(n);parameters.append(wrap);
    }
   }
  }
  const items=node('section');items.append(node('h3',ui('items')));form.append(items);
  for(const [i,item] of draft.items.entries()){
   const wrap=node('fieldset');const selected=field(wrap,ui('items'),options(choiceRows(catalog.items,item.item_code),item.item_code,true));selected.required=true;selected.onchange=()=>{item.item_code=selected.value;};
   field(wrap,ui('weight'),number(item.selection_weight,v=>item.selection_weight=v,1)).required=true;
   field(wrap,ui('modifier'),number(item.price_modifier,v=>item.price_modifier=v,-100,false)).required=true;
   wrap.append(button(ui('remove'),()=>{draft.items.splice(i,1);renderForm();}));items.append(wrap);
  }
  items.append(button(ui('add_item'),()=>{draft.items.push({item_code:'',selection_weight:1,price_modifier:0});renderForm();}));
  const events=node('section');events.append(node('h3',ui('events')));form.append(events);
  const contexts=catalog.contextsByFamily[type.family],forced=c=>c==='pitch'?'always':['eat','drink','treatment','cure','restoration'].includes(c)?'weighted':null;
  for(const [i,event] of draft.events.entries()){
   const wrap=node('fieldset');const selected=field(wrap,ui('events'),options(choiceRows(catalog.events,event.event_code),event.event_code,true));selected.required=true;selected.onchange=()=>event.event_code=selected.value;
   const context=field(wrap,ui('context'),options(contexts.map(c=>[c,param('context.'+c)]),event.context_code));context.onchange=()=>{event.context_code=context.value;event.selection_mode=forced(context.value)||'independent';event.selection_weight=event.selection_mode==='weighted'?1:null;event.probability_override=null;renderForm();};
   const mode=field(wrap,ui('mode'),options(['always','weighted','independent'].map(m=>[m,ui(m)]),event.selection_mode));mode.disabled=!!forced(event.context_code);mode.onchange=()=>{event.selection_mode=mode.value;event.selection_weight=mode.value==='weighted'?1:null;event.probability_override=null;renderForm();};
   if(event.selection_mode==='weighted')field(wrap,ui('weight'),number(event.selection_weight,v=>event.selection_weight=v,1)).required=true;
   if(event.selection_mode==='independent'){const n=field(wrap,ui('probability'),number(event.probability_override,v=>event.probability_override=v,0,false));n.max='100';}
   wrap.append(button(ui('remove'),()=>{draft.events.splice(i,1);renderForm();}));events.append(wrap);
  }
  events.append(button(ui('add_event'),()=>{const context_code=contexts[0],selection_mode=forced(context_code)||'independent';draft.events.push({event_code:'',context_code,selection_mode,selection_weight:selection_mode==='weighted'?1:null,probability_override:null});renderForm();}));
  const actions=node('div');actions.className='toolbar';const submit=node('button',ui('save'));submit.type='submit';actions.append(submit,button(ui('cancel'),()=>{if(permittedDiscard()){draft=null;renderList();}}));
  if(existing)actions.append(button(ui('delete'),async()=>{if(!confirm(ui('confirm_delete')))return;const n=++serial;busy=true;try{await api(route(kind,existing),'DELETE');if(n!==serial||panel.hidden)return;draft=null;existing=null;if(await reload())renderList();}finally{busy=false;}}));
  form.append(actions);panel.append(form);
 }
 async function save(){
  if(busy||!draft)return;
  busy=true;const n=++serial;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{
   const saved=await api(route(kind,existing),existing?'PUT':'POST',draft);
   if(n!==serial||panel.hidden)return;
   existing=idOf(saved);draft=saved;selectedTemplate=saved.template_code??null;baseline=JSON.stringify(draft);
   if(await reload()){renderForm();status(ui('saved'));}
  }catch(e){report(e);}
  finally{busy=false;buttons.forEach(b=>b.disabled=false);}
 }
 function languageChanged(){if(!panel.hidden&&catalog){if(draft)renderForm();else renderList();}}
 return {open,leave,languageChanged};
}
