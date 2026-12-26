import {recordTabs,relationCombobox,translationFields,revealInvalid,imagePicker,associationTable,normalizeSearch} from '../components/record-editor.mjs';
import {publishCsvDownload,clearCsvDownload} from '../components/csv-download.mjs';
const copy=value=>JSON.parse(JSON.stringify(value));
export function copyTemplate(draft,template){
 if(draft.place_type_code!==template.place_type_code)throw Error('place_ui.errors.template');
 return {...draft,template_code:template.code,parameters:copy(template.parameters),items:copy(template.items),events:copy(template.events)};
}
export function translationChanges(saved,values,baseline){
 const changes=[];
 for(const [language,fields] of Object.entries(values)){
  for(const [field,value] of Object.entries(fields)){
   const key=saved[field+'_key'],text=value.trim();
   if(key&&text&&text!==(baseline[language]?.[field]??'').trim())changes.push({key,language,value:text});
  }
 }
 return changes;
}
export function firstInvalidControl(form){
 return [...form.querySelectorAll('input,select,textarea')].find(control=>control.willValidate&&!control.validity.valid)??null;
}
export const durationUnits=Object.freeze({minutes:1,hours:60,days:1440,weeks:10080});
export function durationParts(minutes){
 const unit=Object.keys(durationUnits).reverse().find(u=>Number.isSafeInteger(minutes)&&minutes>0&&minutes%durationUnits[u]===0)??'minutes';
 return {unit,value:minutes==null?'':minutes/durationUnits[unit]};
}
export function durationMinutes(value,unit){
 const factor=durationUnits[unit],n=Number(value);
 return value!==''&&Number.isSafeInteger(n)&&n>=1&&factor&&n<=Math.floor(2147483647/factor)?n*factor:null;
}
// Identifiers are business keys, not secrets. Prefer browser CSPRNG even on origins
// without randomUUID(); if no random API exists, allow the administrator to enter a code.
export function newPlaceCode(kind,random=globalThis.crypto){
 const prefix=kind==='places'?'place_':'tpl_';
 try{
  if(typeof random?.randomUUID==='function')return prefix+random.randomUUID().replaceAll('-','');
 }catch{}
 try{
  if(typeof random?.getRandomValues==='function'){
   const bytes=random.getRandomValues(new Uint8Array(16));
   return prefix+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  }
 }catch{}
 return '';
}
export function attachPlaces({panel,api,contentLanguage,status,openTranslations,allowedRow=()=>true}){
 let imageNames=[],imagesLoaded=false,imagesLoading=false,catalog,kind,draft,existing,serial=0,busy=false,search='',typeFilter='',selectedTemplate=null,baseline='',translationCatalog=null,translations={},translationBaseline='',translationLanguage=null,dialog=null,activeTab='identity',typeDetail=null,editorMessage='',typeDefaults=null,typeBaseline='',typeTexts=null,typeTextBaseline='',opening=false,downloadArea=null,exporting=false;
 const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined){n.textContent=text;n.dir='auto';}return n;};
 const tr=key=>contentLanguage.label(key),ui=k=>tr('place_ui.'+k),param=k=>tr('place_parameters.'+k);
 const business=r=>r?(contentLanguage.message?.(r.name_key,{},true)?.source?contentLanguage.message(r.name_key,{},true).text:(r.american_name??r.code??r.id??tr(r.name_key))):'';
 const idOf=r=>r.code??r.id;
 const lookup=id=>catalog.types.find(t=>t.code===id);
 const field=(root,label,input)=>{const l=node('label',label);l.append(input);root.append(l);return input;};
 const report=e=>{
  const raw=String(e?.message??e??'');const message=raw.startsWith('place_ui.')?tr(raw):raw;
  editorMessage=message;const inline=dialog?.open?dialog.querySelector('[data-place-message]'):panel.querySelector('[data-place-list-message]');
  if(inline){inline.textContent=message;inline.hidden=false;}
  status(message,true);
 };
 const button=(label,fn)=>{const b=node('button',label);b.type='button';b.className='secondary';b.onclick=async()=>{if(busy)return;try{await fn();}catch(e){report(e);}};return b;};
 const options=(choices,value,empty=false)=>{const s=node('select');if(empty)s.add(new Option(ui('none'),''));for(const [v,label] of choices)s.add(new Option(label,v));s.value=value??'';return s;};
 const relation=(root,label,choices,value)=>{
  const select=options(choices,value,true);const l=node('div');l.className='ds-place-field';l.append(node('span',label),relationCombobox(select,choices.map(([code,label])=>({code,label:label.replace(/ \[manquant[^\]]*\]/g,'')})),label,value,{search:ui('search')}));root.append(l);return select;
 };
 const textInput=(v,change)=>{const n=node('input');n.value=v??'';n.oninput=()=>change(n.value);return n;};
 const number=(v,change,min=0,integer=true)=>{const n=node('input');n.type='number';n.step=integer?'1':'any';n.min=String(min);n.value=v??'';n.oninput=()=>change(n.value===''?null:Number(n.value));return n;};
 const check=(v,change)=>{const n=node('input');n.type='checkbox';n.checked=!!v;n.onchange=()=>change(n.checked);return n;};
 const defaults=t=>Object.fromEntries(Object.entries(t.parameter_schema).map(([k,s])=>[k,copy(s.default)]));
 const visible=rows=>rows.filter(r=>allowedRow({code:idOf(r)})||draft&&idOf(r)===idOf(draft));
 const choiceRows=(rows,current)=>rows.filter(r=>allowedRow({code:idOf(r)})||idOf(r)===current).map(r=>[idOf(r),business(r)+' · '+idOf(r)]);
 const editKey=(d,field)=>kind+'.'+idOf(d)+'.'+field;
 const route=(k,id)=>'/api/places/'+k+(id?'/'+encodeURIComponent(id):'');
 function permittedDiscard(){if(typeDetail&&typeDefaults&&(JSON.stringify(typeDefaults)!==typeBaseline||JSON.stringify(typeTexts)!==typeTextBaseline))return confirm(ui('confirm_leave'));return !draft||(JSON.stringify(draft)===baseline&&JSON.stringify(translations)===translationBaseline)||confirm(ui('confirm_leave'));}
 function leave(){if(busy||!permittedDiscard())return false;if(downloadArea)clearCsvDownload(downloadArea);downloadArea=null;serial++;opening=false;draft=null;typeDetail=null;closeDialog();panel.hidden=true;panel.replaceChildren();return true;}
 async function reload(){const ticket=++serial,c=await api('/api/places/catalog');if(ticket!==serial||panel.hidden)return false;catalog=c;return true;}
 async function open(next){kind=next;draft=null;existing=null;typeDetail=null;search='';typeFilter='';selectedTemplate=null;baseline='';if(await reload())renderList();}
 function listRows(){return kind==='place_types'?catalog.types:kind==='place_templates'?catalog.templates:catalog.places;}
 function filteredRows(){const q=search.toLocaleLowerCase();return visible(listRows()).filter(r=>(!typeFilter||kind==='place_types'||r.place_type_code===typeFilter)&&[idOf(r),business(r),kind==='place_types'?ui('family_'+r.family):''].join(' ').toLocaleLowerCase().includes(q));}
 async function exportCsv(filtered){
  if(exporting)return;exporting=true;const target=kind,host=downloadArea;
  try{status(ui('export_preparing'));const blob=await api('/api/places/csv/'+target,filtered?'POST':'GET',filtered?{ids:filteredRows().map(idOf)}:undefined,false,'blob');if(kind!==target||panel.hidden||downloadArea!==host)return;
   const name=target+(filtered?'_filtre':'')+'.csv';publishCsvDownload(blob,name,host,{ready:ui('export_ready'),retry:ui('export_retry')});status(ui('export_ready')+' : '+name);
  }finally{exporting=false;}
 }
 function renderList(){
  if(panel.hidden||!catalog)return;
  closeDialog();if(downloadArea)clearCsvDownload(downloadArea);panel.replaceChildren();
  const listMessage=node('p');listMessage.className='ds-place-error';listMessage.dataset.placeListMessage='';listMessage.setAttribute('role','alert');listMessage.hidden=true;panel.append(listMessage);
  const bar=node('div');bar.className='toolbar ds-place-list-toolbar';
  const query=textInput(search,v=>{search=v;if(kind==='place_types')renderTypeCards();else renderRows();});query.type='search';query.placeholder=ui('search');bar.append(query);
  if(kind!=='place_types'){
   const filter=options(catalog.types.map(r=>[r.code,business(r)]),typeFilter,true);filter.options[0].textContent=ui('all');filter.onchange=()=>{typeFilter=filter.value;renderRows();};const create=button(ui('new'),async()=>{if(opening)return;create.disabled=true;const original=create.textContent;create.textContent=ui('opening');try{await start();}finally{create.disabled=false;create.textContent=original;}});create.className='';bar.append(filter,create);
  }
  bar.append(button(ui('export_all'),()=>exportCsv(false)),button(ui('export_filtered'),()=>exportCsv(true)));
  panel.append(bar);downloadArea=node('div');downloadArea.className='ds-csv-download';downloadArea.hidden=true;downloadArea.setAttribute('role','status');panel.append(downloadArea);
  if(kind==='place_types'){renderTypeCards();return;}
  const wrap=node('div');wrap.className='table-wrap';const table=node('table'),head=node('thead'),row=node('tr'),body=node('tbody');
  for(const name of [ui('name'),ui('code'),ui('type'),...(kind==='places'?[ui('destination')]:[]),ui('edit')])row.append(node('th',name));head.append(row);table.append(head,body);wrap.append(table);panel.append(wrap);
  function renderRows(){
   body.replaceChildren();
   const q=search.toLocaleLowerCase();
   for(const r of filteredRows()){
    const line=node('tr'),nameCell=node('td',business(r));if(contentLanguage.message?.(r.name_key,{},true)?.missing){const mark=node('span',' ○');mark.className='record-missing';mark.title=ui('missing_translation');nameCell.append(mark);}line.append(nameCell,node('td',idOf(r)),node('td',kind==='place_types'?r.family:business(lookup(r.place_type_code))));
    if(kind==='places'){const d=catalog.destinations.find(x=>x.id===r.destination_id);line.append(node('td',d?business(d)+' · '+d.american_name:r.destination_id));}
    const a=node('td');a.append(button(kind==='place_types'?ui('parameters'):ui('edit'),()=>start(r)));line.append(a);body.append(line);
   }
   if(!body.children.length){const line=node('tr'),c=node('td',ui('no_records'));c.colSpan=kind==='places'?5:4;line.append(c);body.append(line);}
  }
  renderRows();
 }
 function closeDialog(){if(dialog){if(dialog.open)dialog.close();dialog.remove();dialog=null;}}
 function dismiss(){if(busy||!permittedDiscard())return;serial++;draft=null;typeDetail=null;editorMessage='';closeDialog();renderList();}
 function ensureDialog(title){
  if(!dialog){dialog=node('dialog');dialog.className='ds-place-dialog edit-dialog';dialog.setAttribute('aria-labelledby','ds-place-dialog-title');dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});panel.append(dialog);}
  const heading=node('div');heading.className='dialog-heading';const h=node('h2',title);h.id='ds-place-dialog-title';const close=button('×',dismiss);close.className='secondary dialog-close';close.setAttribute('aria-label',ui('close'));heading.append(h,close);
  dialog.replaceChildren(heading);
  return dialog;
 }
 function showDialog(){if(!dialog.open)dialog.showModal();}
 function renderTypeCards(){
  const cards=node('div');cards.className='ds-place-type-cards';
  const term=search.toLocaleLowerCase();
  for(const t of filteredRows()){
   const card=node('article');card.className='ds-place-type-card';
   const header=node('div');header.className='ds-place-type-header';const icon=node('span',({sport:'◆',consumption:'◈',commerce:'▣',care:'✚',appearance:'✦'}[t.family]??'•'));icon.setAttribute('aria-hidden','true');icon.className='ds-place-type-icon';const words=node('div');words.append(node('h3',business(t)),node('small',ui('family_'+t.family)));header.append(icon,words);
   const fields=node('p',Object.keys(t.parameter_schema).map(k=>param('fields.'+k)).join(' · '));fields.className='hint';
   const footer=node('div');footer.className='ds-place-type-footer';footer.append(node('small',ui('parameters')+' : '+Object.keys(t.parameter_schema).length),button(ui('edit_defaults'),()=>start(t)));
   card.append(header,fields,footer);cards.append(card);
  }
  if(!cards.children.length)cards.append(node('p',ui('no_records')));
  panel.querySelector('.ds-place-type-cards')?.remove();panel.append(cards);
 }
 function durationField(root,value,change){
  const wrap=node('div');wrap.className='ds-place-field';wrap.append(node('span',param('fields.refresh_minutes')));
  const controls=node('div');controls.className='ds-place-duration';
  const parts=durationParts(value);const amount=number(parts.value,()=>{},1);amount.required=true;amount.setAttribute('aria-label',ui('duration_value'));
  const unit=options(Object.keys(durationUnits).map(u=>[u,ui('unit_'+u)]),parts.unit);unit.setAttribute('aria-label',ui('duration_unit'));
  const update=()=>{amount.max=String(Math.floor(2147483647/durationUnits[unit.value]));const v=durationMinutes(amount.value,unit.value);amount.setCustomValidity(v===null?ui('errors.duration'):'');change(v);};
  amount.oninput=update;unit.onchange=update;amount.max=String(Math.floor(2147483647/durationUnits[unit.value]));controls.append(amount,unit);wrap.append(controls);root.append(wrap);
 }
 function parameterFields(root,type,values,redraw){
  for(const [k,s] of Object.entries(type.parameter_schema)){
   const value=values[k],change=v=>{values[k]=v;};
   if(k==='refresh_minutes'){durationField(root,value,change);continue;}
   if(s.kind==='choice'){
    const ns=k==='pitch_type'?'pitch':'environment';const input=field(root,param('fields.'+k),options(s.choices.map(v=>[v,param(ns+'.'+v)]),value));input.onchange=()=>change(input.value);
    if(k==='pitch_type'){const modifier=node('p');modifier.className='hint ds-place-wide';const show=()=>{const m=catalog.pitchModifiers[input.value];modifier.textContent=(m?param('roll.'+m.roll)+' '+(m.delta>0?'+':'')+m.delta:ui('none'))+' · '+ui('pending_pitch');};input.onchange=()=>{change(input.value);show();};show();root.append(modifier);}
   }else if(s.kind==='integer'||s.kind==='number'){
    if(type.family==='care'&&s.optional){const line=node('div');line.className='ds-place-service';const active=check(value!=null,v=>{change(v?0:null);redraw();});field(line,param('fields.'+k),active);const n=number(value,change,s.min);n.disabled=value==null;n.required=value!=null;n.max='2147483647';n.setAttribute('aria-label',param('fields.'+k)+' · '+ui('price'));line.append(n);root.append(line);}else{const input=field(root,param('fields.'+k),number(value,change,s.min,s.kind==='integer'));input.required=!s.optional;input.max=s.kind==='integer'?'2147483647':'1000000';}
   }else if(s.kind==='code'){
    field(root,param('fields.'+k),textInput(value,v=>change(v||null)));
   }else if(s.kind==='services'){
    for(const service of s.choices){
     const active=Object.hasOwn(value,service),wrap=node('div'),c=check(active,v=>{if(v)value[service]=0;else delete value[service];redraw();});
     wrap.className='ds-place-service';field(wrap,param('services.'+service),c);const n=number(value[service],v=>{value[service]=v;});n.disabled=!active;n.required=active;n.max='2147483647';n.setAttribute('aria-label',param('services.'+service)+' · '+ui('price'));wrap.append(n);root.append(wrap);
    }
   }
  }
 }
 function renderTypeDetail(record){
  if(typeDetail?.code!==record.code||!typeDefaults){typeDefaults=defaults(record);typeBaseline=JSON.stringify(typeDefaults);}
  typeDetail=record;const d=ensureDialog(business(record)+' — '+ui('default_value'));const form=node('form');form.className='ds-place-form';
  const body=node('div');body.className='dialog-body';
  const message=node('p',editorMessage);message.className='ds-place-error';message.dataset.placeMessage='';message.setAttribute('role','alert');message.hidden=!editorMessage;body.append(message);
  const intro=node('div');intro.className='ds-place-type-summary';intro.append(node('p',ui('family_'+record.family)),node('code',record.code),node('p',ui('defaults_hint')));body.append(intro);
  const section=node('section');section.className='ds-place-section ds-place-grid';section.append(node('h3',ui('default_value')));
  parameterFields(section,record,typeDefaults,()=>renderTypeDetail(record));body.append(section);
  const detail=node('details');detail.className='record-advanced';detail.append(node('summary',ui('names_descriptions')));const names={},descriptions={};for(const l of translationCatalog.config.languages){names[l.code]=textInput(typeTexts[l.code].name,v=>typeTexts[l.code].name=v);const d=node('textarea');d.value=typeTexts[l.code].description;d.oninput=()=>typeTexts[l.code].description=d.value;descriptions[l.code]=d;}detail.append(translationFields(translationCatalog.config,[{label:ui('name'),inputs:names},...(record.description_key?[{label:ui('description'),inputs:descriptions,optional:true}]:[])],{language:contentLanguage.language,labels:{language:ui('language'),reference:ui('reference_language'),complete:ui('complete_languages')}}));body.append(detail);
  const footer=node('div');footer.className='dialog-footer';const submit=node('button',ui('save'));submit.type='submit';footer.append(button(ui('cancel'),dismiss),submit);
  form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const controls=[...form.querySelectorAll('button,input,select')].map(b=>[b,b.disabled]);controls.forEach(([b])=>b.disabled=true);
   try{await api('/api/places/place_types/'+encodeURIComponent(record.code)+'/defaults','PUT',{defaults:typeDefaults});typeBaseline=JSON.stringify(typeDefaults);const before=JSON.parse(typeTextBaseline);try{for(const change of translationChanges(record,typeTexts,before)){const p=await api('/api/localization/catalog');if(p.rows.find(r=>r.key===change.key)?.values[change.language]!==change.value)await api('/api/localization','POST',{...change,revision:p.revision,operation:'set'});}typeTextBaseline=JSON.stringify(typeTexts);await contentLanguage.refresh();}catch(e){report(Error(ui('partial_save')+' : '+e.message));return;}typeDetail=null;typeDefaults=null;typeTexts=null;editorMessage='';if(await reload()){renderList();status(ui('saved'));}}
   catch(e){report(e);}finally{busy=false;controls.forEach(([b,disabled])=>b.disabled=disabled);}
  };
  form.append(body,footer);d.append(form);showDialog();
 }
 async function start(record){
  if(opening||busy)return;
  editorMessage='';activeTab='identity';imagesLoaded=false;imagesLoading=false;imageNames=[];
  const notice=panel.querySelector('[data-place-list-message]');if(notice){notice.hidden=true;notice.textContent='';}
  if(kind==='place_types'){typeDetail=null;typeDefaults=null;typeTexts=null;const ticket=++serial;opening=true;try{const dict=await api('/api/localization/catalog');if(ticket!==serial||panel.hidden)return;translationCatalog=dict;typeTexts={};for(const l of dict.config.languages){const n=dict.rows.find(x=>x.key===record.name_key)?.values?.[l.code];const d=dict.rows.find(x=>x.key===record.description_key)?.values?.[l.code];typeTexts[l.code]={name:typeof n==='string'?n:'',description:typeof d==='string'?d:''};}typeTextBaseline=JSON.stringify(typeTexts);renderTypeDetail(record);}finally{if(ticket===serial)opening=false;}return;}
  const ticket=++serial,targetKind=kind;
  opening=true;
  try{
   const nextExisting=record?idOf(record):null;
   const type=lookup(typeFilter)||catalog.types[0];
   if(!type&&!record)throw Error('place_ui.errors.type');
   // Do not expose a partially initialized draft to the language-change listener.
   const [nextDraft,dictionary]=await Promise.all([
    record?api(route(targetKind,nextExisting)):Promise.resolve({code:newPlaceCode(targetKind),place_type_code:type.code,destination_id:'',template_code:null,description_key:null,illustration_file:null,parameters:defaults(type),items:[],events:[]}),
    api('/api/localization/catalog')
   ]);
   if(ticket!==serial||panel.hidden||kind!==targetKind)return;
   const nextTranslations={};
   if(!dictionary?.config?.languages?.length||!Array.isArray(dictionary.rows))throw Error('place_ui.errors.translation_catalog');
   for(const lang of dictionary.config.languages){
    const n=dictionary.rows.find(x=>x.key===nextDraft.name_key)?.values?.[lang.code],d=dictionary.rows.find(x=>x.key===nextDraft.description_key)?.values?.[lang.code];
    nextTranslations[lang.code]={name:typeof n==='string'?n:'',description:typeof d==='string'?d:''};
   }
   existing=nextExisting;draft=nextDraft;translationCatalog=dictionary;translations=nextTranslations;
   translationLanguage=dictionary.config.languages.some(l=>l.code===contentLanguage.language)?contentLanguage.language:dictionary.config.defaultLanguage;
   translationBaseline=JSON.stringify(translations);selectedTemplate=draft.template_code??null;baseline=JSON.stringify(draft);
   renderForm();
  }catch(e){
   if(ticket!==serial||panel.hidden||kind!==targetKind)return;
   draft=null;existing=null;closeDialog();report(e);
  }finally{if(ticket===serial)opening=false;}
 }
 async function loadPlaceImages(){
  if(kind!=='places'||!draft||imagesLoaded||imagesLoading)return;
  const current=draft;imagesLoading=true;
  try{
   const images=await api('/api/image-files/places');
   if(draft!==current||panel.hidden)return;
   imageNames=images;imagesLoaded=true;
   if(activeTab==='visual')renderForm();
  }catch(e){if(draft===current)report(e);}
  finally{if(draft===current)imagesLoading=false;}
 }
 function renderForm(){
  if(!draft||panel.hidden)return;
  const title=(existing?ui('edit'):ui('new'))+' · '+ui(kind==='place_templates'?'template_record':'place_record')+(existing?' — '+business(draft):'');
  const d=ensureDialog(title);const form=node('form');form.className='ds-place-form';form.noValidate=true;form.onsubmit=async e=>{e.preventDefault();if(revealInvalid(form,tabs))return;await save();};
  let tabs;
  const body=node('div');body.className='dialog-body ds-place-body';const message=node('p',editorMessage);message.className='ds-place-error';message.dataset.placeMessage='';message.setAttribute('role','alert');message.hidden=!editorMessage;body.append(message);form.append(body);
  const identity=node('section');identity.className='ds-place-section ds-place-grid';identity.append(node('h3',ui('identity_short')));body.append(identity);
  const idInput=field(identity,ui('code'),textInput(idOf(draft),v=>{draft.code=v;}));idInput.required=true;idInput.placeholder=ui('code_placeholder');idInput.pattern='[a-z][a-z0-9_]{0,79}';idInput.readOnly=!!existing;const advanced=node('details');advanced.className='record-advanced ds-place-wide';advanced.append(node('summary',ui('technical')),idInput.parentElement);if(!idInput.value)advanced.open=true;identity.append(advanced);
  const type=lookup(draft.place_type_code),typeInput=field(identity,ui('type'),options(catalog.types.map(t=>[t.code,business(t)]),type.code));typeInput.disabled=!!existing;
  typeInput.onchange=()=>{if(!confirm(ui('confirm_apply'))){typeInput.value=type.code;return;}draft.place_type_code=typeInput.value;draft.parameters=defaults(lookup(typeInput.value));draft.template_code=null;selectedTemplate=null;draft.items=[];draft.events=[];renderForm();};
  const visual=node('section');visual.className='ds-place-section';
  if(kind==='places'){
   const destination=relation(identity,ui('destination'),catalog.destinations.map(d=>[d.id,business(d)+' · '+d.american_name+' · '+(d.territory_id??'')+' · '+d.id]),draft.destination_id);destination.required=true;destination.onchange=()=>{draft.destination_id=destination.value;};
   const templateBox=node('div');templateBox.className='ds-place-template';identity.append(templateBox);const tpl=relation(templateBox,ui('template'),choiceRows(catalog.templates.filter(t=>t.place_type_code===type.code),selectedTemplate),selectedTemplate);
   tpl.onchange=()=>{selectedTemplate=tpl.value||null;if(!selectedTemplate)draft.template_code=null;};
   templateBox.append(button(ui('apply'),async()=>{
    if(!tpl.value)return;if(!confirm(ui('confirm_apply')))return;
    const n=++serial,t=await api(route('place_templates',tpl.value));if(n!==serial||!draft||panel.hidden)return;
    draft=copyTemplate(draft,t);selectedTemplate=draft.template_code;renderForm();
   }));
   const file=textInput(draft.illustration_file,v=>{draft.illustration_file=v||null;});file.maxLength=200;if(imagesLoaded){visual.append(imagePicker(file,'places',imageNames,{label:ui('illustration'),missing:ui('no_image'),remove:ui('remove'),search:ui('search')}));}else{const load=button(ui('opening'),loadPlaceImages);visual.append(load);}const iconSelect=field(visual,'Icône WorldMap',options([['','Automatique'],['stadium','Stade'],['tavern','Taverne'],['shop','Échoppe'],['blacksmith','Forge'],['apothecary','Apothicaire'],['inn','Auberge'],['fallback','Générique']],draft.icon_code));iconSelect.onchange=()=>{draft.icon_code=iconSelect.value||null;};body.append(visual);
  }
  const naming=node('section');naming.className='ds-place-section ds-place-grid';naming.append(node('h3',ui('names_descriptions')));body.append(naming);
  const cfg=translationCatalog.config,lang=translationLanguage||cfg.defaultLanguage,names={},descriptions={};
  const primary=field(identity,ui('name'),textInput(translations[cfg.defaultLanguage].name,v=>{translations[cfg.defaultLanguage].name=v;if(names[cfg.defaultLanguage]){names[cfg.defaultLanguage].value=v;names[cfg.defaultLanguage].dispatchEvent(new Event('input'));}}));primary.maxLength=180;primary.dir='auto';
  for(const l of cfg.languages){const text=translations[l.code];names[l.code]=textInput(text.name,v=>{text.name=v;if(l.code===cfg.defaultLanguage)primary.value=v;});names[l.code].maxLength=180;const d=node('textarea');d.value=text.description;d.rows=3;d.maxLength=2000;d.oninput=()=>{text.description=d.value;if(d.value.trim())draft.description_key='enabled';};descriptions[l.code]=d;}
  naming.append(translationFields(cfg,[{label:ui('name'),inputs:names},{label:ui('description'),inputs:descriptions,optional:true}],{language:lang,labels:{language:ui('language'),reference:ui('reference_language'),complete:ui('complete_languages'),onLanguage:v=>{translationLanguage=v;}}}));
  const note=node('p',ui('translation_hint'));note.className='hint ds-place-wide';naming.append(note);
  if(draft.description_key)naming.append(button(ui('detach_description'),()=>{if(!confirm(ui('confirm_detach')))return;for(const value of Object.values(translations))value.description='';draft.description_key=null;renderForm();}));
  const parameters=node('section');parameters.className='ds-place-section ds-place-grid';parameters.append(node('h3',ui('parameters')));body.append(parameters);
  parameterFields(parameters,type,draft.parameters,renderForm);
  const items=node('section');items.className='ds-place-section';items.append(node('h3',ui('items')+' ('+draft.items.length+')'));body.append(items);
  const addItemRows=associationTable(items,[ui('items'),ui('weight'),ui('modifier'),ui('remove')]);
  for(const [i,item] of draft.items.entries()){
   const r=catalog.items.find(r=>r.code===item.item_code),name=node('span',r?business(r):item.item_code);
   const weight=number(item.selection_weight,v=>item.selection_weight=v,1);weight.required=true;weight.setAttribute('aria-label',ui('weight')+' '+name.textContent);
   const price=number(item.price_modifier,v=>item.price_modifier=v,-100,false);price.required=true;price.setAttribute('aria-label',ui('modifier')+' '+name.textContent);
   addItemRows([name,weight,price,button(ui('remove'),()=>{draft.items.splice(i,1);renderForm();})]);
  }
  const addPanel=node('details');addPanel.className='record-add-items';addPanel.append(node('summary',ui('add_item')));
  const search=node('input');search.type='search';search.placeholder=ui('search');search.setAttribute('aria-label',ui('search'));
  const kindFilter=options([['',ui('all')],['consumable',ui('item_consumable')],['equipment',ui('item_equipment')]],'');
  const choices=node('div');choices.className='record-multi-options';const chosen=new Set();
  const refresh=()=>{choices.replaceChildren();for(const r of catalog.items.filter(r=>allowedRow(r)&&!draft.items.some(x=>x.item_code===r.code)&&(!kindFilter.value||r.kind===kindFilter.value)&&normalizeSearch(business(r)+' '+r.code).includes(normalizeSearch(search.value)))){const l=node('label',business(r)),c=check(chosen.has(r.code),v=>{if(v)chosen.add(r.code);else chosen.delete(r.code);});l.prepend(c);choices.append(l);}};
  search.oninput=refresh;kindFilter.onchange=refresh;refresh();addPanel.append(search,kindFilter,choices,button(ui('add_selected'),()=>{for(const item_code of chosen)draft.items.push({item_code,selection_weight:1,price_modifier:0});renderForm();}));items.append(addPanel);
  const events=node('section');events.className='ds-place-section';events.append(node('h3',ui('events')+' ('+draft.events.length+')'));body.append(events);
  const contexts=catalog.contextsByFamily[type.family],forced=c=>c==='pitch'?'always':['eat','drink','treatment','cure','restoration'].includes(c)?'weighted':null;
  const cards=node('div');cards.className='ds-place-event-cards';events.append(cards);
  for(const [i,event] of draft.events.entries()){
   const card=node('article');card.className='ds-place-event-card';
   const head=node('div');head.className='ds-place-event-head';
   const choices=catalog.events.filter(r=>allowedRow({code:idOf(r)})||idOf(r)===event.event_code).map(r=>[idOf(r),business(r)]).filter(([code])=>code===event.event_code||!draft.events.some((other,j)=>j!==i&&other.context_code===event.context_code&&other.event_code===code)).sort((a,b)=>a[1].localeCompare(b[1],contentLanguage.language));
   const selected=relation(head,contentLanguage.language==='fr'?'Événement':'Event',choices,event.event_code);selected.required=true;
   selected.onchange=()=>{event.event_code=selected.value;validateDuplicates();};
   const remove=button('×',()=>{draft.events.splice(i,1);renderForm();});remove.className='secondary ds-place-event-remove';remove.title=ui('remove');remove.setAttribute('aria-label',ui('remove'));head.append(remove);
   const fields=node('div');fields.className='ds-place-event-fields';
   const context=field(fields,ui('context'),options(contexts.map(c=>[c,param('context.'+c)]),event.context_code));context.onchange=()=>{event.context_code=context.value;event.selection_mode=forced(context.value)||'independent';event.selection_weight=event.selection_mode==='weighted'?1:null;event.probability_override=null;renderForm();};
   const mode=field(fields,ui('mode'),options(['always','weighted','independent'].map(m=>[m,ui(m)]),event.selection_mode));mode.disabled=!!forced(event.context_code);mode.onchange=()=>{event.selection_mode=mode.value;event.selection_weight=mode.value==='weighted'?1:null;event.probability_override=null;renderForm();};
   if(event.selection_mode==='weighted'){const value=field(fields,ui('weight'),number(event.selection_weight,v=>event.selection_weight=v,1));value.required=true;}
   if(event.selection_mode==='independent'){const value=field(fields,ui('probability'),number(event.probability_override,v=>event.probability_override=v,0,false));value.max='100';value.placeholder=ui('default_value');}
   const error=node('p');error.className='ds-place-error';error.setAttribute('role','alert');error.hidden=true;
   const explanation=node('p',contentLanguage.language==='fr'?({always:'Sélection systématique si les conditions sont remplies.',weighted:'Sélection parmi les événements éligibles, selon leur poids relatif.',independent:'Tirage indépendant selon la probabilité configurée.'}[event.selection_mode]??''):({always:'Always selected when eligible.',weighted:'Selected among eligible events by relative weight.',independent:'Independent draw using the configured probability.'}[event.selection_mode]??''));explanation.className='hint ds-place-event-hint';
   card.append(head,fields,explanation,error);cards.append(card);
   function validateDuplicates(){
    const duplicate=!!event.event_code&&draft.events.some((other,j)=>j!==i&&other.context_code===event.context_code&&other.event_code===event.event_code);
    const message=duplicate?(contentLanguage.language==='fr'?'Association déjà présente.':'Association already exists.'):'';
    selected.setCustomValidity(message);error.textContent=message;error.hidden=!duplicate;
   }
   validateDuplicates();
  }
  const addEvent=button('+ '+ui('add_event'),()=>{const context_code=contexts[0],selection_mode=forced(context_code)||'independent';draft.events.push({event_code:'',context_code,selection_mode,selection_weight:selection_mode==='weighted'?1:null,probability_override:null});renderForm();dialog.querySelector('.ds-place-event-card:last-child input[role=combobox]')?.focus();});addEvent.className='secondary ds-place-event-add';events.append(addEvent);
  const sections=[['identity',ui('identity_short'),identity],['parameters',ui('parameters'),parameters],['items',ui('items')+' ('+draft.items.length+')',items],['events',ui('events')+' ('+draft.events.length+')',events],['names',ui('names_descriptions'),naming],...(kind==='places'?[['visual',ui('illustration'),visual]]:[])];
  tabs=recordTabs(form,sections,{initial:activeTab,label:ui('sections'),onChange:key=>{activeTab=key;body.scrollTop=0;if(key==='visual')void loadPlaceImages();}});
  const actions=node('div');actions.className='dialog-footer ds-place-actions';const submit=node('button',ui('save'));submit.type='submit';actions.append(submit,button(ui('cancel'),dismiss));
  if(existing){const removeRecord=button(ui('delete'),async()=>{if(!confirm(ui('confirm_delete')))return;const n=++serial;busy=true;try{await api(route(kind,existing),'DELETE');if(n!==serial||panel.hidden)return;draft=null;existing=null;closeDialog();if(await reload())renderList();}finally{busy=false;}});removeRecord.classList.add('danger','ds-place-delete');actions.append(removeRecord);}
  form.append(actions);d.append(form);showDialog();if(activeTab==='visual')void loadPlaceImages();
 }
 async function save(){
  if(busy||!draft)return;
  busy=true;const n=++serial;const controls=[...dialog.querySelectorAll('button,input,textarea,select')].map(b=>[b,b.disabled]);controls.forEach(([b])=>b.disabled=true);
  try{
   const saved=await api(route(kind,existing),existing?'PUT':'POST',draft);
   if(n!==serial||panel.hidden)return;
   existing=idOf(saved);draft=saved;selectedTemplate=saved.template_code??null;baseline=JSON.stringify(draft);
   try{
    const previous=JSON.parse(translationBaseline||'{}');
    for(const change of translationChanges(saved,translations,previous)){
     const p=await api('/api/localization/catalog');
     if(p.rows.find(r=>r.key===change.key)?.values[change.language]!==change.value)await api('/api/localization','POST',{...change,revision:p.revision,operation:'set'});
    }
    translationBaseline=JSON.stringify(translations);await contentLanguage.refresh();
   }catch(e){if(await reload())renderForm();report(Error(ui('partial_save')+' : '+e.message));return;}

   if(await reload()){const top=panel.scrollTop;draft=null;editorMessage='';closeDialog();renderList();panel.scrollTop=top;status(ui('saved'));}
  }catch(e){report(e);}
  finally{busy=false;controls.forEach(([b,disabled])=>b.disabled=disabled);}
 }
 function languageChanged(){if(!panel.hidden&&catalog&&!busy&&!opening){if(draft)renderForm();else if(typeDetail)renderTypeDetail(typeDetail);else renderList();}}
 return {open,leave,languageChanged};
}
