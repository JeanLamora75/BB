const words={fr:{title:'Races',intro:'Morphologie des joueurs adultes',race:'Race',male:'Masculin',female:'Féminin',height_cm:'Taille (cm)',weight_kg:'Poids (kg)',min:'Minimum',mean:'Moyenne',max:'Maximum',save:'Enregistrer',cancel:'Annuler les modifications',saved:'Référentiel enregistré',invalid:'Entiers positifs requis : minimum ≤ moyenne ≤ maximum.',discard:'Abandonner les modifications ?',retry:'Réessayer',note:'Ces bornes concernent uniquement la future génération automatique. Les joueurs existants restent inchangés.',conflict:'Le référentiel a changé. Rechargez avant de sauvegarder.',error:'Enregistrement impossible'},en:{title:'Races',intro:'Adult player morphology',race:'Race',male:'Male',female:'Female',height_cm:'Height (cm)',weight_kg:'Weight (kg)',min:'Minimum',mean:'Mean',max:'Maximum',save:'Save',cancel:'Discard changes',saved:'Catalogue saved',invalid:'Positive integers required: minimum ≤ mean ≤ maximum.',discard:'Discard changes?',retry:'Retry',note:'These bounds apply only to future automatic generation. Existing players are unchanged.',conflict:'The catalogue has changed. Reload before saving.',error:'Unable to save'}};
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,action,secondary=false)=>{const e=node('button',text,secondary?'secondary':null);e.type='button';e.onclick=action;return e;};
export function attachRaces({panel,api,contentLanguage}){
 let catalog,id,draft,dirty=false,saving=false,sequence=0,notice='';
 const t=k=>(words[contentLanguage.language]??words.en)[k];
 const fields=['height_cm','weight_kg'],bounds=['min','mean','max'],sexes=['male','female'];
 const current=()=>catalog.races.find(r=>r.id===id);
 function reset(){draft=structuredClone(current().morphology);dirty=false;}
 function leave(){if(saving||dirty&&!confirm(t('discard')))return false;sequence++;dirty=false;panel.hidden=true;return true;}
 async function open(){const n=++sequence;panel.hidden=false;panel.replaceChildren(node('p','…'));try{const data=await api('/api/races');if(n!==sequence)return;catalog=data;id=catalog.races.some(r=>r.id===id)?id:catalog.races[0].id;reset();notice='';render();}catch(e){if(n===sequence)panel.replaceChildren(node('p',e.message),button(t('retry'),open,true));}}
 function render(){
  if(!catalog||panel.hidden)return;
  const title=node('h2',t('intro')),hint=node('p',t('note'),'race-hint'),picker=node('select');picker.setAttribute('aria-label',t('race'));for(const race of catalog.races)picker.add(new Option(contentLanguage.label('races.'+race.id.toLowerCase().replaceAll('-','_')+'.name'),race.id));picker.value=id;picker.disabled=saving;
  picker.onchange=()=>{if(dirty&&!confirm(t('discard'))){picker.value=id;return;}id=picker.value;reset();notice='';render();};
  const form=node('form'),panels=node('div',null,'race-panels'),message=node('p',notice,'race-message');message.setAttribute('role','status');
  const save=node('button',t('save'));save.type='submit';const controls=[];
  const validate=()=>{let valid=true;for(const sex of sexes)for(const metric of fields){const r=draft[sex][metric];const ok=bounds.every(k=>Number.isSafeInteger(r[k])&&r[k]>0)&&r.min<=r.mean&&r.mean<=r.max;valid&&=ok;for(const c of controls.filter(c=>c.dataset.sex===sex&&c.dataset.metric===metric))c.setAttribute('aria-invalid',String(!ok));}save.disabled=saving||!dirty||!valid;message.textContent=valid?notice:t('invalid');return valid;};
  for(const sex of sexes){const card=node('fieldset',null,'race-card');card.append(node('legend',t(sex)));for(const metric of fields){card.append(node('h3',t(metric)));const row=node('div',null,'race-values');for(const k of bounds){const label=node('label',t(k)),input=node('input');input.type='number';input.min='1';input.step='1';input.required=true;input.value=draft[sex][metric][k]??'';input.dataset.sex=sex;input.dataset.metric=metric;input.dataset.bound=k;input.setAttribute('aria-label',[t(sex),t(metric),t(k)].join(' · '));input.disabled=saving;input.oninput=()=>{draft[sex][metric][k]=input.value===''?null:input.valueAsNumber;dirty=true;notice='';validate();};controls.push(input);label.append(input);row.append(label);}card.append(row);}panels.append(card);}
  const actions=node('div',null,'race-actions');actions.append(button(t('cancel'),()=>{reset();notice='';render();},true),save);actions.firstChild.disabled=saving;
  form.append(panels,message,actions);form.onsubmit=async e=>{e.preventDefault();if(saving||!dirty||!validate())return;saving=true;render();try{catalog=await api('/api/races/'+encodeURIComponent(id),'PUT',{morphology:draft,revision:catalog.revision});reset();notice=t('saved');}catch(e){notice=t('error')+' : '+e.message;}finally{saving=false;render();}};
  const label=node('label',t('race'));label.append(picker);panel.replaceChildren(title,hint,label,form);validate();
 }
 return {open,leave,languageChanged(){render();}};
}
