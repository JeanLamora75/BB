const words={fr:{title:'Blessures',injury:'Blessure',severity:'Gravité',unit:'Unité',duration:'Durée',hours:'Heures',matches:'Matchs',none:'Non renseignée',light:'Légère',moderate:'Modérée',severe:'Grave',fatal:'Mortelle',save:'Enregistrer',discard:'Abandonner les modifications ?',saved:'Catalogue enregistré',note:'Les conséquences historiques restent inchangées. Les durées concernent les futures blessures.'},en:{title:'Injuries',injury:'Injury',severity:'Severity',unit:'Unit',duration:'Duration',hours:'Hours',matches:'Matches',none:'Not specified',light:'Light',moderate:'Moderate',severe:'Severe',fatal:'Fatal',save:'Save',discard:'Discard changes?',saved:'Catalogue saved',note:'Historical consequences remain unchanged. Durations apply to future injuries.'}};
const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
export function attachInjuries({panel,api,contentLanguage,onSaved}){
 let catalog,id,creating=false,dirty=false,saving=false,sequence=0;
 const t=k=>(words[contentLanguage.language]??words.en)[k];
 function leave(){if(saving||dirty&&!confirm(t('discard')))return false;sequence++;dirty=false;panel.hidden=true;return true;}
 async function open(){const n=++sequence;panel.hidden=false;panel.replaceChildren(node('p','…'));try{const data=await api('/api/injuries');if(n!==sequence)return;catalog=data;id=catalog.injuries.some(i=>i.id===id)?id:catalog.injuries[0].id;creating=false;dirty=false;render();}catch(e){if(n===sequence)panel.replaceChildren(node('p',e.message));}}
 function render(){
  if(!catalog||panel.hidden)return;
  const injury=creating?{id:'',severity:'moderate',durationHours:null,durationMatches:null}:catalog.injuries.find(i=>i.id===id),form=node('form'),picker=node('select'),severity=node('select'),unit=node('select'),duration=node('input'),message=node('p'),save=node('button',t('save'));
  picker.add(new Option(contentLanguage.language==='fr'?'Nouvelle blessure':'New injury','__new'));for(const i of catalog.injuries)picker.add(new Option(contentLanguage.label('injuries.'+i.id+'.name'),i.id));picker.value=creating?'__new':id;
  const code=node('input');code.value=injury.id;code.disabled=!creating;code.required=true;code.pattern='[a-z][a-z0-9_]{0,79}';
  const fr=node('input'),en=node('input');
  for(const c of [fr,en]){c.required=true;c.maxLength=200;c.disabled=!creating;}
  if(!creating){api('/api/localization/catalog').then(p=>{if(!form.isConnected)return;const row=p.rows.find(r=>r.key==='injuries.'+id+'.name');fr.value=row?.values.fr??'';en.value=row?.values.en??'';fr.disabled=false;en.disabled=false;validate();}).catch(e=>message.textContent=e.message);}
  for(const v of ['none','light','moderate','severe','fatal'])severity.add(new Option(t(v),v));severity.value=injury.severity??'none';
  for(const v of ['none','hours','matches'])unit.add(new Option(t(v),v));unit.value=injury.durationHours!==null?'hours':injury.durationMatches!=null?'matches':'none';
  duration.type='number';duration.min='0';duration.step='1';duration.value=injury.durationHours??injury.durationMatches??'';
  save.type='submit';message.setAttribute('role','status');
  const validate=()=>{duration.disabled=saving||unit.value==='none';save.disabled=saving||!dirty||fr.disabled||en.disabled||!code.checkValidity()||!fr.value.trim()||!en.value.trim()||severity.value==='none'||unit.value!=='none'&&(!Number.isSafeInteger(duration.valueAsNumber)||duration.valueAsNumber<0);};
  picker.onchange=()=>{if(dirty&&!confirm(t('discard'))){picker.value=creating?'__new':id;return;}creating=picker.value==='__new';if(!creating)id=picker.value;dirty=false;render();};
  for(const c of [severity,unit,duration,code,fr,en])c.oninput=()=>{dirty=true;validate();};
  for(const [key,c] of [['injury',picker],['Code',code],['Français',fr],['English',en],['severity',severity],['unit',unit],['duration',duration]]){const label=node('label',t(key)??key);label.append(c);form.append(label);}
  form.append(save,message);form.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;saving=true;let catalogueSaved=false;for(const c of [picker,severity,unit,duration,save,code,fr,en])c.disabled=true;try{const target=creating?code.value:id;catalog=await api('/api/injuries/'+encodeURIComponent(target),creating?'POST':'PUT',{severity:severity.value,durationHours:unit.value==='hours'?duration.valueAsNumber:null,durationMatches:unit.value==='matches'?duration.valueAsNumber:null,revision:catalog.revision});id=target;creating=false;catalogueSaved=true;code.disabled=true;for(const [language,c] of [['fr',fr],['en',en]]){const key='injuries.'+id+'.name',p=await api('/api/localization/catalog');if(p.rows.find(r=>r.key===key)?.values[language]!==c.value.trim())await api('/api/localization','POST',{key,language,value:c.value.trim(),revision:p.revision,operation:'set'});}dirty=false;await contentLanguage.refresh();await onSaved?.();render();panel.append(node('p',t('saved')));}catch(e){message.textContent=(catalogueSaved?(contentLanguage.language==='fr'?'Catalogue enregistré ; traductions à terminer. Réessayez : ':'Catalogue saved; translations pending. Retry: '):'')+e.message;}finally{saving=false;for(const c of [picker,severity,unit,duration,fr,en])c.disabled=false;code.disabled=!creating;validate();}};
  panel.replaceChildren(node('h2',t('title')),node('p',t('note')),form);validate();
 }
 return {open,leave,languageChanged(){if(!dirty&&!saving)render();}};
}
