import {attachWorldPopulation} from '/editors/world-population.mjs';
import {attachRecruitment} from '/editors/recruitment.mjs';
import {attachClubConfig} from '/editors/club-initialization.mjs';
import {attachInjuries} from '/editors/injuries.mjs';
import {attachRaces} from '/editors/races.mjs';
import {attachPlayers} from '/editors/players.mjs';
import {effectFields,setEffectField} from '/editors/effect-fields.mjs';
import {recordTabs,revealInvalid,relationCombobox,translationFields,recordSignature,imagePicker} from './components/record-editor.mjs';
import {publishCsvDownload,clearCsvDownload} from './components/csv-download.mjs';
import {attachPlaces} from '/editors/places.mjs';
import {attachOverview} from '/components/overview.mjs';
import {createSponsorView,referenceImage} from '/components/sponsor-view.mjs';
import {encodeReferenceCsv} from '/components/reference-csv.mjs';
import {businessLabel,businessValue,qualificationGroup,nameKey,generatedCode,searchableSelect} from '/components/business-labels.mjs';
import {createContentLanguage} from '/components/content-language.mjs';
import {attachLocalization} from '/editors/localization.mjs';
import {attachLaboratory} from '/editors/laboratory.mjs';
import {attachItemPreview} from '/editors/items.mjs';
import {attachObjectiveEditor} from '/editors/objectives.mjs';
import {attachIllustrationGallery} from '/editors/event-illustrations.mjs';
import {attachEventEditor} from '/editors/events.mjs';
import {attachResolutionEditor} from '/editors/resolutions.mjs';
import {attachEffectEditor} from '/editors/effects.mjs';
const geography=['regions','territories','destinations'];
const geoKey=(t,id)=>t+'.'+id.toLowerCase().replaceAll('-','_');
const keyStem=(t,id)=>geography.includes(t)?geoKey(t,id):t+'.'+id;
const el=id=>document.getElementById(id);
let config,domain,token,current,records=[],editing=null,epoch=0,sortKey='created_at',ascending=false,busy=false,shared=false;
const filters=new Map();
let destinationLabels=new Map(),geoTabs=null,geoBaseline='',geoTranslationBaseline=new Map();
const compactEditor=t=>geography.includes(t)||t==='effects';
const ux=k=>{const m=contentLanguage.message('place_ui.'+k,{},true);return m.source?m.text:k;};
let visibleRows=[],csvPlan=null,resolutionPayload=null,objectivePayload=null,eventPayload=null;
function status(s,error=false){el('status').textContent=s;el('status').classList.toggle('error',error);const m=el('editorStatus');m.textContent=error?s:'';m.hidden=!error||!el('editor').open;const l=el('localization').querySelector('[data-editor-status]');l.textContent=error?s:'';l.hidden=!error||!el('localization').querySelector('[data-editor]').open;}
async function api(path,method='GET',data,confirmed=false,format='json',signal){const options={method,signal,headers:{'x-bb-token':token??''}};if(confirmed)options.headers['x-bb-confirm-shared']='yes';if(data!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(data);}const r=await fetch(path,options);if(format==='response')return r;if(r.ok&&format==='blob')return r.blob();const v=await r.json();if(!r.ok)throw Error(v.error??'Erreur');return v;}
const contentLanguage=createContentLanguage({api,select:el('contentLanguage'),status});
let openLocalization,overview,placeEditor;
const illustrationArea=document.createElement('section');illustrationArea.hidden=true;illustrationArea.id='illustrationArea';el('referenceArea').after(illustrationArea);
const illustrationOpen=document.createElement('button');illustrationOpen.type='button';illustrationOpen.className='secondary';illustrationOpen.textContent='Illustrations des événements';illustrationOpen.disabled=true;el('nav-mechanics').append(illustrationOpen);
function hideIllustrations(){illustrationArea.hidden=true;illustrationArea.replaceChildren();illustrationOpen.setAttribute('aria-current','false');}
illustrationOpen.onclick=async()=>{
 if(busy||!leaveOverview())return;
 const n=++epoch;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);
 for(const b of el('nav').querySelectorAll('button'))b.setAttribute('aria-current','false');
 illustrationOpen.setAttribute('aria-current','true');illustrationArea.hidden=false;el('title').textContent='Illustrations des événements';status('');
 try{await attachIllustrationGallery({container:illustrationArea,api,manage:true,active:()=>n===epoch&&!illustrationArea.hidden});}catch(e){if(n===epoch)status(e.message,true);}
};

const populationArea=document.createElement('section');populationArea.id='worldPopulationArea';populationArea.hidden=true;el('referenceArea').after(populationArea);
const populationOpen=document.createElement('button');populationOpen.type='button';populationOpen.className='secondary';populationOpen.textContent='Peuplement du monde';populationOpen.disabled=true;el('nav-geography').append(populationOpen);
const population=attachWorldPopulation({panel:populationArea,api,contentLanguage});
populationOpen.onclick=async()=>{if(busy||!leaveOverview())return;epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);for(const b of el('nav').querySelectorAll('button'))b.setAttribute('aria-current','false');populationOpen.setAttribute('aria-current','true');el('title').textContent='Peuplement du monde';status('');await population.open();};
attachClubConfig({button:el('clubConfigOpen'),dialog:el('clubConfigDialog'),api});
const recruitment=attachRecruitment({panel:el('recruitmentArea'),api});
el('recruitmentOpen').onclick=async()=>{if(busy||!leaveOverview())return;epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);for(const b of el('nav').querySelectorAll('button'))b.setAttribute('aria-current','false');el('recruitmentOpen').setAttribute('aria-current','true');el('title').textContent='Marché du recrutement';status('');await recruitment.open();};
const injuryEditor=attachInjuries({panel:el('injuryArea'),api,contentLanguage,onSaved:async()=>{({domain}=await api('/api/config'));}});
const raceEditor=attachRaces({panel:el('raceArea'),api,contentLanguage});
const playerEditor=attachPlayers({panel:el('playerArea'),api,contentLanguage});
function leaveOverview(){if(!recruitment.leave())return false;el('recruitmentOpen').setAttribute('aria-current','false');if(!injuryEditor.leave()||!raceEditor.leave()||!playerEditor.leave())return false;if(placeEditor&&!placeEditor.leave())return false;hideIllustrations();population.leave();populationOpen.setAttribute('aria-current','false');overview?.leave();el('overview').hidden=true;el('overviewOpen').setAttribute('aria-current','false');return true;}
const relationCache=new Map();let technical=false,qualification=false;const sharedName=(name,id)=>contentLanguage.label(name+'.'+id.toLowerCase().replaceAll('-','_')+'.name');
const unknownReference=(t,r)=>{const dictionary=t==='conditions'&&r.target==='character'?({race:domain?.races,role:domain?.positions,skills:domain?.skills}[r.metric]):t==='effects'&&r.type?.startsWith('skill_')?domain?.skills:null;const id=t==='effects'?r.reference_code:r.value;return dictionary&&typeof id==='string'&&!Object.hasOwn(dictionary,id)?id:null;};
const labelFor=(t,r)=>(unknownReference(t,r)?'[Référence inconnue : '+unknownReference(t,r)+'] ':'')+(r.archived?'[À corriger · archivé] ':'')+(geography.includes(t)?businessLabel(t,r,contentLanguage,{technical}).replace(/ \[traduction manquante[^\]]*\]/g,''):businessLabel(t,r,contentLanguage,{technical}));
async function relationRows(t){const rows=await api(endpoint(t)+'?metadata=creation');relationCache.set(t,rows);return rows;}
function relationName(t,code){const r=relationCache.get(t)?.find(x=>x.code===code);return r?labelFor(t,r):code?'Référence non chargée':'';}
function allowedRow(r){return qualification||!qualificationGroup(r.code);}

function closeEditor(){if(el('editor').open)el('editor').close();}
function showEditor(){el('editorStatus').hidden=true;if(!el('editor').open)el('editor').showModal();el('editor').querySelector('.dialog-body').scrollTop=0;}
function cancelEditor(){if(busy)return;if(compactEditor(current)&&recordSignature(el('fields'))!==geoBaseline&&!confirm(ux('confirm_leave')))return;epoch++;closeEditor();}
el('editor').addEventListener('cancel',e=>{e.preventDefault();cancelEditor();});el('closeEditor').onclick=cancelEditor;
function translatedName(key){return key?contentLanguage.label(key):'';}
const endpoint=(table=current)=>'/api/references/'+table;
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.className='secondary';b.onclick=()=>Promise.resolve().then(fn).catch(e=>status(e.message,true));return b;}
function cell(row,tag,value){const c=document.createElement(tag);c.textContent=value??'';row.append(c);return c;}
function display(v){return v===null?'':typeof v==='object'?JSON.stringify(v):String(v??'');}
const choiceLabels={hours:'Heures',medical_unavailability:'Indisponibilité médicale',daily:'Quotidien',consume:'Consommation',equip:'Équipement',match_validated:'Match validé',training:'Entraînement',has_active_training_bonus:'Bonus d’entraînement actif',eq:'Égal',ne:'Différent',lt:'Inférieur',lte:'Inférieur ou égal',gt:'Supérieur',gte:'Supérieur ou égal',consumable:'Consommable',equipment:'Équipement',health_delta:'Variation de santé',health_restore:'Restauration de santé',strength_delta:'Variation de force',reputation_delta:'Variation de réputation',treasury_delta:'Variation de trésorerie',character:'Personnage',team:'Équipe',dice:'Dé',weighted:'Pondéré',fixed:'Fixe',match:'Match',best_tier:'Meilleur palier',all_tiers:'Cumul des paliers'};
const choiceLabel=v=>v==='travel'?ux('trigger_option_travel'):v==='all_characters'?ux('effect_option_all_characters'):['M','V','P','L'].includes(v)?ux('category_'+v.toLowerCase()):({M:'Métropole',V:'Ville',P:'Village',L:'L (catégorie cartographique)',local:'Local',territorial:'Territorial',regional:'Régional',interregional:'Interrégional',global:'Mondial',coach:'Entraîneur',stat_delta:'Variation de statistique',injury_add:'Attribuer une blessure',injury_remove:'Traiter une blessure',skill_add:'Attribuer une compétence',skill_remove:'Retirer une compétence',item_add:'Attribuer un objet',item_remove:'Retirer un objet',instant:'Immédiate',permanent:'Permanente',matches:'Plusieurs matchs',days:'Jours',condition:'Sous condition',career:'Carrière',contains:'Contient',not_contains:'Ne contient pas'}[v]??domain?.metrics[v]?.fr??Object.values(domain?.stats??{}).find(s=>s[v])?.[v]?.[0]??choiceLabels[v]??businessValue(v));
function fieldDisplay(v,f,k){if(k==='created_at')return v?new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short'}).format(new Date(v)):'Inconnue';if(f?.relation)return relationName(f.relation,v);if(f?.kind==='destination')return v?(destinationLabels.get(v)??v+' [indisponible]'):'';if(['name_key','description_key','slogan_key'].includes(k)&&v)return translatedName(v);if(k==='metric')return choiceLabel(v);return f?.choices?choiceLabel(v)??'':display(v);}
function incomplete(t,r){return (t==='items'?['icon_file','description_key']:t==='sponsors'?['description_key','slogan_key','logo_file','origin_destination_id','reach']:[]).some(k=>!r[k]);}
function makeFilters(preserve=false){
 const prior=preserve?new Map(filters):new Map();el('filters').replaceChildren();filters.clear();
 for(const [k,f] of Object.entries(config[current].fields)){
  if(!f.choices&&!f.relation&&f.kind!=='destination')continue;
  const select=document.createElement('select');select.setAttribute('aria-label','Filtrer : '+f.label);select.add(new Option(f.label+' : tous',''));
  const values=f.choices??[...new Set(records.filter(allowedRow).map(r=>r[k]).filter(v=>v!==null&&v!==undefined))].sort();
  for(const v of values)select.add(new Option(f.choices?choiceLabel(v):f.kind==='destination'?(destinationLabels.get(v)??v):relationName(f.relation,v),v));
  if(f.optional)select.add(new Option('Sans '+f.label,'__none__'));
  select.value=prior.get(k)??'';if(select.value)filters.set(k,select.value);select.onchange=()=>{filters.set(k,select.value);render();};el('filters').append(select);
 }
 if(current==='destinations'){const select=document.createElement('select');select.setAttribute('aria-label','Filtrer : Région');select.add(new Option('Région : toutes',''));for(const r of relationCache.get('regions')??[])select.add(new Option(labelFor('regions',r),r.code));select.add(new Option('Sans région','__none__'));select.value=prior.get('__region')??'';if(select.value)filters.set('__region',select.value);select.onchange=()=>{filters.set('__region',select.value);render();};el('filters').append(select);}
 if(['items','sponsors'].includes(current)){const select=document.createElement('select');select.setAttribute('aria-label','Complétude');for(const [v,l] of [['','Informations : toutes'],['missing','Informations manquantes'],['complete','Informations renseignées']])select.add(new Option(l,v));select.onchange=()=>{filters.set('__completeness',select.value);render();};el('filters').append(select);}
}
const sponsorView=createSponsorView({area:el('referenceArea'),table:el('referenceArea').querySelector('.table-wrap'),api,labelFor,fieldDisplay,incomplete,edit,button,status});
function render(){
 if(!current)return;
 el('eventSimulatorOpen').hidden=current!=='events';
 const d=config[current];el('head').replaceChildren();el('rows').replaceChildren();
 const h=document.createElement('tr');
 const columns=current==='items'&&!technical?[['icon_file','Icône'],['business_name','Nom métier'],['kind','Type'],['price','Prix'],['resolution_code','Résolution'],['__complete','Complétude'],['created_at','Créé le']]:current==='sponsors'&&!technical?[['logo_file','Logo'],['business_name','Nom métier'],['slogan_key','Slogan'],['origin_destination_id','Origine'],['reach','Rayonnement'],['__complete','Complétude'],['created_at','Créé le']]:[['business_name','Nom métier'],...(technical?[['code','Code technique']]:[]),...Object.entries(d.fields).filter(([k])=>technical||k!=='name_key').map(([k,f])=>[k,f.label]),['created_at','Créé le']];
 for(const [k,label] of columns){
  const th=cell(h,'th','');th.setAttribute('aria-sort',sortKey===k?(ascending?'ascending':'descending'):'none');
  if(['sponsors','items','objectives','events','effects','resolutions','conditions','triggers'].includes(current)&&['logo_file','icon_file','__complete'].includes(k)){th.textContent=label;continue;}
  const b=button(label+(sortKey===k?(ascending?' ↑':' ↓'):''),()=>{if(sortKey===k)ascending=!ascending;else{sortKey=k;ascending=k!=='created_at';}render();});b.className='sort';if(k==='created_at')b.dataset.dateSort='yes';th.append(b);
 }
 cell(h,'th','Actions');el('head').append(h);
 const query=el('search').value.toLowerCase();
 const visible=records.filter(r=>allowedRow(r)&&(labelFor(current,r).toLowerCase().includes(query)||Object.entries(r).some(([k,v])=>(display(v)+' '+fieldDisplay(v,d.fields[k],k)).toLowerCase().includes(query)))&&[...filters].every(([k,v])=>!v||(k==='__region'?((relationCache.get('territories')?.find(t=>t.code===r.territory_id)?.region_id??'__none__')===v):k==='__completeness'?(v==='missing')===incomplete(current,r):v==='__none__'?r[k]===null:display(r[k])===v)));
 visible.sort((a,b)=>{const x=sortKey==='business_name'?labelFor(current,a):a[sortKey],y=sortKey==='business_name'?labelFor(current,b):b[sortKey];if(sortKey==='created_at'){if(x==null||y==null)return (x==null?(y==null?0:1):-1)||a.code.localeCompare(b.code);return (ascending?1:-1)*(Date.parse(x)-Date.parse(y))||a.code.localeCompare(b.code);}const cmp=x==null?(y==null?0:1):y==null?-1:typeof x==='number'&&typeof y==='number'?x-y:fieldDisplay(x,d.fields[sortKey],sortKey).localeCompare(fieldDisplay(y,d.fields[sortKey],sortKey),'fr',{numeric:true});return (ascending?cmp:-cmp)||a.code.localeCompare(b.code);});
 visibleRows=visible;
 for(const r of visible){
  const tr=document.createElement('tr');if(['sponsors','items','objectives','events','effects','resolutions','conditions','triggers'].includes(current))tr.dataset.sponsorCode=r.code;for(const [k] of columns){const td=cell(tr,'td',k==='business_name'?labelFor(current,r):fieldDisplay(r[k],d.fields[k],k));if(k==='created_at')td.className='creation-date';if(k==='business_name'&&geography.includes(current)&&contentLanguage.message(r.name_key,{},true).missing){const mark=document.createElement('span');mark.className='record-missing';mark.textContent=' ○';mark.title=ux('missing_translation');mark.setAttribute('aria-label',ux('missing_translation'));td.append(mark);}if(!technical&&((current==='sponsors'&&k==='logo_file')||(current==='items'&&k==='icon_file')))td.replaceChildren(referenceImage(current,r));if(['sponsors','items','objectives','events','effects','resolutions','conditions','triggers'].includes(current)&&k==='business_name'){const view=button(labelFor(current,r),()=>sponsorView.select(r));view.className='sp-name secondary';view.dataset.sponsorCode=r.code;td.replaceChildren(view);}if(k==='__complete')td.textContent=incomplete(current,r)?'À compléter':'Renseigné';}
  const actions=cell(tr,'td','');if(geography.includes(current))actions.append(button('Modifier',()=>edit(r)));else actions.append(button('Modifier',()=>edit(r)),button('Dupliquer',()=>edit({...r,sourceCode:r.code,code:''},true)),button('Supprimer',async()=>{if(busy)return;const t=current;if(confirm('Supprimer '+labelFor(t,r)+' ?')){await api(endpoint(t)+'/'+r.code,'DELETE');if(current===t){await load();status('Supprimé');}}}));el('rows').append(tr);
 }
 if(!visible.length){const tr=document.createElement('tr'),td=cell(tr,'td',records.length?'Aucun résultat pour ces filtres.':'Aucun enregistrement. Cliquez sur Nouveau pour commencer.');td.colSpan=columns.length+1;td.className='empty';el('rows').append(tr);}
 sponsorView.render(visible,['sponsors','items','objectives','events','effects','resolutions','conditions','triggers'].includes(current)&&!el('referenceArea').hidden,current);
}
async function load(preserve=false){const n=++epoch,t=current;const result=await relationRows(t);if(t==='sponsors'){const places=await api('/api/destinations');if(n!==epoch||t!==current)return;destinationLabels=new Map(places.map(p=>[p.id,(p.name_key?labelFor('destinations',{...p,code:p.id,american_name:p.label}):p.label)+' · '+p.territoryId]));}await Promise.all([...new Set(Object.values(config[t].fields).filter(f=>f.relation).map(f=>f.relation))].map(relationRows));if(t==='destinations')await relationRows('regions');if(n!==epoch||t!==current)return;records=result;makeFilters(preserve);render();status(records.length+' enregistrement(s)');}
async function choose(t,completeness=''){if(busy)return;if(!leaveOverview())return;try{localStorage.setItem('bb.ds.last-reference',t)}catch{}el('localization').hidden=true;el('laboratory').hidden=true;el('referenceArea').hidden=false;closeCsv();current=t;records=[];editing=null;sortKey='created_at';ascending=false;closeEditor();el('dependencies').hidden=true;el('search').value='';el('title').textContent=config[t].label;makeFilters();render();for(const b of el('nav').querySelectorAll('button[data-table]')){const active=b.dataset.table===t;b.setAttribute('aria-current',String(active));if(active)b.closest('details').open=true;}await load();if(completeness==='missing'&&current===t&&!el('referenceArea').hidden){const filter=el('filters').querySelector('[aria-label="Complétude"]');if(filter){filter.value='missing';filter.dispatchEvent(new Event('change'));}}}
function showDependencies(groups){
 const node=el('dependencies');node.replaceChildren();node.hidden=false;shared=groups.length>0;
 if(compactEditor(current)){node.hidden=!shared;if(!shared)return;const d=document.createElement('details'),s=document.createElement('summary');s.textContent=ux('linked_references')+' : '+groups.reduce((n,g)=>n+(g.codes?.length??0),0)+(groups.some(g=>g.truncated)?'+':'');d.append(s);for(const g of groups){const p=document.createElement('p');p.textContent=g.label+' : '+g.codes.join(', ')+(g.truncated?' …':'');d.append(p);}node.append(d);return;}
 const title=document.createElement('strong');title.textContent=shared?'Donnée utilisée par d’autres contenus':'Aucune dépendance directe détectée';node.append(title);
 for(const g of groups){const p=document.createElement('p');p.textContent=g.label+' : '+g.codes.join(', ')+(g.truncated?' …':'');node.append(p);}
 if(shared){const p=document.createElement('p');p.textContent='Une modification affectera ces références. Dupliquez la donnée si vous souhaitez conserver l’original.';node.append(p);}
}
async function edit(r={},duplicate=false){
 if(busy)return;
 el('form').querySelector(':scope > .record-tabs')?.remove();
 const priorPreview=el('effectPreview').closest('.effect-simulation-tab');if(priorPreview){priorPreview.before(el('effectPreview'));priorPreview.remove();}
 closeCsv();
 el('itemPreview').hidden=true;objectivePayload=null;eventPayload=null;el('objectiveEditor').hidden=true;el('eventEditor').hidden=true;el('effectPreview').hidden=true;el('resolutionEditor').hidden=true;resolutionPayload=null;
 const t=current,n=++epoch;geoTabs=null;el('form').noValidate=compactEditor(t);el('editor').classList.toggle('record-event',t==='events');el('editor').classList.toggle('record-effect',t==='effects');el('editor').classList.toggle('record-geo',geography.includes(t));el('editor').classList.toggle('record-small',t==='regions');editing=duplicate?null:r.code||null;shared=false;closeEditor();el('dependencies').hidden=true;el('editorTitle').textContent=t==='effects'?(editing?ux('edit')+' — '+labelFor(t,r):ux('effect_new')):editing?'Modifier '+(geography.includes(t)?labelFor(t,r).replace(/ \[traduction manquante[^\]]*\]/g,''):labelFor(t,r)):'Nouvel enregistrement';el('fields').replaceChildren();
 if(editing){const groups=await api(endpoint(t)+'/'+editing+'/dependencies');if(n!==epoch||t!==current)return;showDependencies(groups);}
 const imageNames=['items','sponsors','territories','destinations'].includes(t)?await api('/api/image-files/'+t):[];const sponsorCatalog=(t==='sponsors'||t==='resolutions'||compactEditor(t))?await api('/api/localization/catalog'):null;if(n!==epoch||t!==current)return;
 const generated=editing??(geography.includes(t)?'':generatedCode(t));const originalKey=editing?r.name_key:null;const nameInput=document.createElement('input');nameInput.placeholder='Nom métier en anglais';nameInput.maxLength=180;const existingName=(editing||duplicate)?contentLanguage.message(nameKey(t,r),{},true):null;nameInput.value=geography.includes(t)?(sponsorCatalog?.rows.find(x=>x.key===r.name_key)?.values[sponsorCatalog.config.defaultLanguage]??''):(existingName?.source==='en'&&!existingName.invalid?existingName.text:'');if(editing&&!nameInput.value)nameInput.placeholder=labelFor(t,r);const nameLabel=document.createElement('label');nameLabel.className='business-name-field';nameLabel.textContent='Nom métier de référence (anglais)';nameLabel.append(nameInput);el('fields').append(nameLabel);
 const techDetails=document.createElement('details');techDetails.className='technical-fields';techDetails.open=technical;const techTitle=document.createElement('summary');techTitle.textContent='Identifiants techniques (avancé)';techDetails.append(techTitle);el('fields').append(techDetails);
 for(const [key,f] of Object.entries({code:{label:'Code technique'},...config[t].fields})){
  const label=document.createElement('label');label.textContent=f.label;label.dataset.field=key;let input,relationPicker=null;
  if(f.kind==='image'||f.kind==='destination'){
   input=document.createElement('select');input.add(new Option('— Aucun —',''));
   const choices=f.kind==='image'?imageNames.map(name=>[name,name]):[...destinationLabels];
   for(const [value,title] of choices)input.add(new Option(title,value));
   if(r[key]&&!choices.some(([v])=>v===r[key]))choices.push([r[key],r[key]+' [indisponible]']);
   relationPicker=searchableSelect(input,choices.map(([code,label])=>({code,label})),f.label,r[key]??'');
  }else if(f.choices||f.relation){
   input=document.createElement('select');input.add(new Option(f.optional?'— Aucun —':'— Choisir —',''));
   if(f.choices)for(const x of f.choices)input.add(new Option(choiceLabel(x),x));
   else{const options=await relationRows(f.relation);if(n!==epoch||t!==current)return;const choices=options.filter(x=>((!x.archived&&allowedRow(x))||x.code===r[key])&&(key!=='capital_destination_id'||t!=='territories'||x.territory_id===r.code)).map(x=>({code:x.code,label:labelFor(f.relation,x)}));if(t==='items'&&key==='resolution_code')choices.sort((a,b)=>a.label.localeCompare(b.label,undefined,{sensitivity:'base',numeric:true}));relationPicker=(compactEditor(t)?relationCombobox:searchableSelect)(input,choices.map(o=>({...o,label:geography.includes(t)?o.label.replace(/ \[traduction manquante[^\]]*\]/g,''):o.label})),f.label,r[key]??'',{search:ux('search')});}
  }else if(f.kind==='scalar'){
   const wrap=document.createElement('span');wrap.className='scalar';const type=document.createElement('select');type.setAttribute('aria-label','Type de valeur');for(const [v,l] of [['string','Texte'],['number','Nombre'],['boolean','Booléen']])type.add(new Option(l,v));
   type.value=['string','number','boolean'].includes(typeof r[key])?typeof r[key]:'string';
   input=document.createElement('input');input.name=key;input.required=true;
   const refresh=()=>{input.type=type.value==='number'?'number':'text';input.step='any';input.placeholder=type.value==='boolean'?'true / false':'';input.dataset.scalar=type.value;};
   type.onchange=()=>{input.value='';refresh();};refresh();input.value=r[key]===undefined?'':String(r[key]);wrap.append(type,input);label.append(wrap);el('fields').append(label);continue;
  }else {input=document.createElement('input');input.type=['integer','percent'].includes(f.kind)?'number':'text';if(f.kind==='percent')input.step='any';if(f.min!==undefined)input.min=f.min;if(f.max!==undefined)input.max=f.max;}
  input.name=key;input.required=!f.optional;input.value=key==='code'?generated:key==='name_key'?(originalKey??keyStem(t,generated)+'.name'):r[key]??'';if(key==='code'){input.pattern=geography.includes(t)?({regions:'R[0-9]{2,6}',territories:'[A-Z][A-Z0-9]{1,15}(?:\\-[A-Z0-9]{1,15})?',destinations:'BB\\-D[0-9]{4,10}'}[t]):'[a-z][a-z0-9_]{0,79}';input.title=geography.includes(t)?'Identifiant géographique stable (R01, CA, BB-D0001 selon le référentiel)':'Minuscules, chiffres et underscores ; commence par une lettre';if(editing)input.readOnly=true;}
  label.append(relationPicker??input);
  if(f.kind==='image'){
   const preview=document.createElement('img');preview.className='asset-preview';preview.alt='';preview.hidden=true;
   const message=document.createElement('span');message.className='hint';const placeholder=document.createElement('span');placeholder.className='asset-placeholder';placeholder.textContent=key==='logo_file'?'Logo non disponible':'Image non disponible';
   const refresh=()=>{input.setCustomValidity('');placeholder.hidden=true;const fallback=key==='illustration_file'?el('fields').querySelector('[name=icon_file]')?.value:'';const name=input.value||fallback;if(!name){preview.hidden=true;placeholder.hidden=false;preview.removeAttribute('src');message.textContent='Image non renseignée — remplacement';return;}preview.hidden=false;message.textContent=input.value?'':'Aperçu de l’icône';preview.src='/api/image-files/'+t+'/'+encodeURIComponent(name)+'/preview';};
   preview.onerror=()=>{if(input.value&&input.value!==r[key])input.setCustomValidity('Le fichier sélectionné ne peut pas être affiché.');const fallback=key==='illustration_file'?el('fields').querySelector('[name=icon_file]')?.value:'';if(fallback&&preview.getAttribute('src')!=='/api/image-files/'+t+'/'+encodeURIComponent(fallback)+'/preview'){preview.src='/api/image-files/'+t+'/'+encodeURIComponent(fallback)+'/preview';message.textContent='Illustration indisponible — icône';return;}preview.hidden=true;placeholder.hidden=false;message.textContent='Image indisponible — remplacement';};
   preview.onload=()=>{preview.hidden=false;};input.addEventListener('change',refresh);if(key==='illustration_file')el('fields').querySelector('[name=icon_file]')?.addEventListener('change',refresh);label.append(preview,placeholder,message);refresh();
  }
  if(['description_key','slogan_key'].includes(key)){
   const stem=key.replace('_key',''),source=sponsorCatalog?.rows.find(x=>x.key===r[key]);
   input.hidden=true;label.textContent=stem==='description'?'Description':'Slogan';label.append(input);
   for(const lang of geography.includes(t)?sponsorCatalog.config.languages.map(l=>l.code):['en','fr']){
    const caption=document.createElement('span');caption.textContent=sponsorCatalog?.config.languages.find(l=>l.code===lang)?.label??lang.toUpperCase();const text=document.createElement(stem==='description'?'textarea':'input');text.dataset.sponsorText=key;text.dataset.language=lang;text.maxLength=stem==='description'?2000:300;text.value=typeof source?.values[lang]==='string'?source.values[lang]:'';
    text.addEventListener('input',()=>{if(!input.value&&text.value.trim())input.value=keyStem(t,el('fields').querySelector('[name=code]').value)+'.'+stem;});if(geography.includes(t)){const details=document.createElement('details'),summary=document.createElement('summary');details.open=lang===sponsorCatalog.config.defaultLanguage;summary.textContent=caption.textContent;text.dir='auto';details.append(summary,text);label.append(details);}else label.append(caption,text);
   }
   if(duplicate&&r[key])input.value=keyStem(t,generated)+'.'+stem;
   label.append(button('Dissocier le texte',()=>{input.value='';for(const text of label.querySelectorAll('[data-sponsor-text]'))text.value='';}));
  }
  if(key==='name_key'){const hint=document.createElement('span');hint.className='hint';hint.dataset.translationHint='yes';const update=()=>{hint.textContent=translatedName(input.value);};input.addEventListener('input',update);update();label.append(hint,button('Ouvrir les traductions',async()=>{if(!input.value.trim())throw Error('Saisir une clé de traduction');if(!confirm('Ouvrir la localisation ? Les modifications non enregistrées de cette fiche seront abandonnées.'))return;await showLocalization(input.value.trim());}));}if(f.relation){const hint=document.createElement('span');hint.className='hint';hint.textContent='Référence : '+config[f.relation].label;label.append(hint);}((key==='code'&&!geography.includes(t))||key==='name_key'?techDetails:el('fields')).append(label);
 }
 if(['conditions','effects','objectives'].includes(t)){
  const get=k=>el('fields').querySelector('[name="'+k+'"]');const target=get('target'),metric=get('metric'),type=get('type'),modality=get('modality'),period=get('period');
  const options=(input,values,optional=false)=>{const prev=input.value;input.replaceChildren(new Option(optional?'— Aucun —':'— Choisir —',''));for(const [v,l] of values)input.add(new Option(l,v));input.value=values.some(x=>x[0]===prev)?prev:'';};
  const oldRef=get('reference_code');let refSelect,previousReference=null,previousType=null;
  if(oldRef){refSelect=document.createElement('select');refSelect.name='reference_code';oldRef.replaceWith(refSelect);refSelect.add(new Option('— Aucun —',''));}
  const items=t==='effects'||t==='conditions'?await relationRows('items'):[];if(n!==epoch||t!==current)return;if(t==='effects'){const h=document.createElement('span');h.className='hint';h.dataset.effectHelp='';type.closest('[data-field]').firstChild.textContent=ux('effect_type');for(const opt of type.options)opt.textContent=opt.value?ux('effect_option_'+opt.value):'— '+ux('choose')+' —';type.closest('[data-field]').append(h);const cond=get('duration_condition_code');cond.closest('[data-field]').firstChild.textContent=ux('effect_condition');const combo=cond.closest('.record-combo');combo?.querySelector('input')?.setAttribute('aria-label',ux('effect_condition'));}
  function refresh(initial=false){
   if(t==='conditions'){
    options(metric,Object.entries(domain.stats[target.value]??{}).map(([k,f])=>[k,f[0]]));
    const kind=domain.stats[target.value]?.[metric.value]?.[2],op=get('operator');options(op,(['integer','gauge','counter'].includes(kind)?['eq','ne','lt','lte','gt','gte']:['skill','injury','item'].includes(kind)?['contains','not_contains']:['eq','ne']).map(v=>[v,choiceLabel(v)]));
    const val=get('value'),scalar=val.parentElement.querySelector('select');const numeric=['integer','gauge','counter'].includes(kind);const expected=numeric?'number':kind==='boolean'?'boolean':'string';if(scalar.value!==expected){scalar.value=expected;scalar.dispatchEvent(new Event('change'));}
    let choices=null;if(kind==='skill')choices=Object.keys(domain.skills).map(k=>[k,sharedName('skills',k)]);if(kind==='reference'&&target.value==='character'&&['race','role'].includes(metric.value)){const name=metric.value==='race'?'races':'positions';choices=Object.keys(domain[name]).map(k=>[k,sharedName(name,k)]);}if(kind==='injury')choices=Object.keys(domain.injuries).map(k=>[k,sharedName('injuries',k)]);if(kind==='status')choices=Object.entries(domain.statuses);if(kind==='item')choices=items.map(x=>[x.code,labelFor('items',x)]);if(kind==='boolean')choices=[['true','Oui'],['false','Non']];
    let picker=val.parentElement.querySelector('[data-domain-value]');if(!picker){picker=document.createElement('select');picker.dataset.domainValue='yes';val.after(picker);picker.onchange=()=>val.value=picker.value;}
    picker.hidden=!choices;val.hidden=!!choices;scalar.hidden=true;val.required=!choices;picker.required=!!choices;if(choices){if(r.metric===metric.value&&r.target===target.value&&r.value===val.value&&val.value&&!choices.some(([id])=>id===val.value))choices.push([val.value,val.value+' · référence inconnue']);options(picker,choices);picker.value=val.value;if(!picker.value)val.value='';}
   }else if(t==='effects'){
    const state=effectFields(type.value,target.value,metric.value,modality.value),{numeric,item,reference,selected}=state;
    const label=(input,text)=>{const container=input.closest('[data-field]');container.firstChild.textContent=text;};
    const field=(input,visible,required=visible)=>setEffectField(input,visible,{required});
    const effectChoice=v=>v==='hours'?(contentLanguage.language==='fr'?'Heures':'Hours'):v==='medical_unavailability'?(contentLanguage.language==='fr'?'Indisponibilité médicale':'Medical unavailability'):ux('effect_option_'+v);
    const langIndex=contentLanguage.language==='fr'?0:1;
    options(target,(numeric?Object.keys(domain.modifiable):item?['team']:reference||type.value==='medical_unavailability'?['character']:[]).map(v=>[v,effectChoice(v)]));label(target,ux('effect_target'));
    if(!target.value&&reference)target.value=item?'team':'character';
    if((numeric||type.value==='medical_unavailability')&&!target.value)target.value='character';
    field(target,selected);
    options(metric,(numeric?domain.modifiable[target.value]??[]:[]).map(v=>[v,domain.stats[target.value]?.[v]?.[langIndex]??choiceLabel(v)]),!numeric);field(metric,numeric);label(metric,ux('effect_statistic'));
    const lang=contentLanguage.language;
    const refs=item?items.filter(x=>allowedRow(x)||x.code===r.reference_code).map(x=>[x.code,labelFor('items',x)]):reference==='skill'?Object.keys(domain.skills).map(k=>[k,sharedName('skills',k)]):reference==='injury'?Object.keys(domain.injuries).map(k=>[k,sharedName('injuries',k)]):[];
    // Keep an existing legacy reference visible rather than silently dropping it.
    if(initial&&reference&&r.reference_code&&!refs.some(([code])=>code===r.reference_code))refs.push([r.reference_code,r.reference_code+' · '+ux('effect_unavailable')]);
    if(initial||reference!==previousReference){
     const oldPicker=refSelect.closest('.record-combo');if(oldPicker)oldPicker.replaceWith(refSelect);
     if(!initial)refSelect.value='';
     options(refSelect,refs,false);if(initial&&reference&&r.reference_code)refSelect.value=r.reference_code;
     const refLabel=refSelect.closest('[data-field]');refLabel.querySelector('[data-effect-empty]')?.remove();
     if(reference){label(refSelect,ux('effect_'+reference));const picker=relationCombobox(refSelect,refs.map(([code,label])=>({code,label})),ux('effect_'+reference),refSelect.value,{search:ux('search')});refLabel.append(picker);if(!refs.length){const empty=document.createElement('span');empty.className='hint';empty.dataset.effectEmpty='';empty.textContent=ux('effect_empty_'+reference);refLabel.append(empty);}}
     previousReference=reference;
    }
    field(refSelect,!!reference);
    const val=get('value');if(!initial&&(previousType==='stat_delta')!==numeric)val.value='';field(val,numeric||item);label(val,ux(item?'effect_quantity':'effect_delta'));if(item)val.min='1';else val.removeAttribute('min');previousType=type.value;
    const allowed=effectFields(type.value,target.value,metric.value,modality.value).modalities;options(modality,allowed.map(v=>[v,effectChoice(v)]));if(allowed.length===1)modality.value=allowed[0];field(modality,selected);label(modality,ux('effect_modality'));
    const next=effectFields(type.value,target.value,metric.value,modality.value);
    const dur=get('duration'),cond=get('duration_condition_code');field(dur,next.duration);label(dur,modality.value==='hours'?(contentLanguage.language==='fr'?'Durée en heures':'Duration in hours'):ux(modality.value==='matches'?'effect_matches':'effect_days'));field(cond,next.condition);
    const conditionPicker=cond.closest('.record-combo');if(conditionPicker&&!next.condition){cond.dispatchEvent(new Event('change'));}
    const help=type.closest('[data-field]').querySelector('[data-effect-help]');if(help)help.textContent=ux(selected?'effect_help_'+type.value:'effect_choose_type');
    const p=el('effectPreview');p.querySelector('[data-test]').disabled=!selected||!!reference&&!refs.length;
   }else{
    options(metric,Object.entries(domain.metrics).filter(([,m])=>m.targets.includes(target.value)).map(([k,m])=>[k,m.fr+(m.availability==='future'?' [futur · simulation]':m.availability==='conditional'?' [conditionnel]':'')]));const count=get('period_matches');count.disabled=period.value!=='matches';count.required=!count.disabled;if(count.disabled)count.value='';
   }
  }
  if(!target.value)target.value=t==='objectives'?'team':'character';if(period&&!period.value)period.value='match';
  for(const node of [target,metric,type,modality,period].filter(Boolean))node.addEventListener('change',()=>refresh());refresh(true);
 }
 const codeInput=el('fields').querySelector('[name=code]'),keyInput=el('fields').querySelector('[name=name_key]');if(!editing&&keyInput)codeInput.addEventListener('input',()=>{keyInput.value=keyStem(t,codeInput.value)+'.name';if(t==='sponsors'||t==='items'||geography.includes(t))for(const k of ['description_key','slogan_key']){const i=el('fields').querySelector('[name='+k+']');if(i?.value)i.value=keyStem(t,codeInput.value)+'.'+k.replace('_key','');}});
 const translationButton=keyInput&&[...keyInput.parentElement.querySelectorAll('button')][0];if(translationButton)nameLabel.append(translationButton);
 nameInput.id='businessName';nameInput.required=!editing&&!technical&&!geography.includes(t);
 if(geography.includes(t)){
  const fields=el('fields'),cfg=sponsorCatalog.config,ref=cfg.defaultLanguage;
  const get=k=>fields.querySelector('[data-field='+k+']');
  const names={},descriptions={},values=sponsorCatalog.rows.find(x=>x.key===r.name_key)?.values??{};
  nameInput.placeholder=ux('game_name');nameInput.value=typeof values[ref]==='string'?values[ref]:'';
  for(const lang of cfg.languages){
   const input=lang.code===ref?nameInput:document.createElement('input');input.maxLength=180;input.dataset.sponsorText='name_key';input.dataset.language=lang.code;input.value=typeof values[lang.code]==='string'?values[lang.code]:'';names[lang.code]=input;
   descriptions[lang.code]=get('description_key').querySelector('[data-language="'+lang.code+'"]');
  }
  const translations=translationFields(cfg,[{label:ux('game_name'),inputs:names},{label:ux('description'),inputs:descriptions,optional:true}],{language:contentLanguage.language,labels:{language:ux('language'),reference:ux('reference_language'),complete:ux('complete_languages')}});
  const identity=document.createElement('section');identity.className='record-grid';
  for(const key of (t==='regions'?['reference_name']:t==='territories'?['reference_name','region_id','capital_destination_id']:['american_name','territory_id','category'])){const f=get(key);if(f){for(const hint of f.querySelectorAll('.hint'))hint.remove();identity.append(f);}}
  techTitle.textContent=ux('technical');const code=get('code');if(editing){techDetails.append(code);techDetails.open=false;}else identity.prepend(code);
  if(t==='territories'&&!editing){const capital=identity.querySelector('[name=capital_destination_id]');capital.disabled=true;const combo=capital.parentElement.querySelector('input[type=search]');if(combo)combo.disabled=true;const hint=document.createElement('small');hint.textContent=ux('capital_after_save');capital.parentElement.append(hint);}
  if(t==='destinations'){const territory=identity.querySelector('[name=territory_id]'),l=document.createElement('label'),out=document.createElement('output');l.textContent=ux('territory_region');l.append(out);const update=()=>{const r=relationCache.get('territories')?.find(x=>x.code===territory.value);out.textContent=r?.region_id?relationName('regions',r.region_id).replace(/ \[traduction manquante[^\]]*\]/g,''):'—';};territory.addEventListener('change',update);update();identity.append(l);}
  const descriptionKey=get('description_key').querySelector('[name=description_key]');descriptionKey.type='hidden';techDetails.append(descriptionKey);
  const detach=button(ux('detach_description'),()=>{if(!confirm(ux('confirm_detach')))return;descriptionKey.value='';for(const input of Object.values(descriptions)){input.value='';input.dispatchEvent(new Event('input'));}});if(descriptionKey.value||Object.values(descriptions).some(input=>input.value.trim()))translations.append(detach);
  const oldNameButton=nameLabel.querySelector('button');if(oldNameButton)oldNameButton.remove();
  for(const button of techDetails.querySelectorAll('button'))button.remove();
  identity.append(techDetails);
  const tr=document.createElement('section');tr.append(translations);
  const visual=get(t==='territories'?'coat_of_arms_file':'illustration_file');if(visual){const input=visual.querySelector('input[name]');visual.replaceChildren(imagePicker(input,t,imageNames,{label:ux(t==='territories'?'coat_of_arms':'illustration'),missing:ux('no_image'),remove:ux('remove'),search:ux('search')}));}
  fields.replaceChildren(identity,tr,...(visual?[visual]:[]));
  if(t!=='regions'){geoTabs=recordTabs(fields,[['identity',ux('identity_short'),identity],['translations',ux('names_descriptions'),tr],['visual',ux(t==='territories'?'coat_of_arms':'illustration'),visual]],{label:ux('sections'),onChange:()=>el('editor').querySelector('.dialog-body').scrollTop=0});el('form').prepend(geoTabs.nav);}
  geoBaseline=recordSignature(fields);geoTranslationBaseline=new Map([...fields.querySelectorAll('[data-sponsor-text]')].map(x=>[x.dataset.sponsorText+':'+x.dataset.language,x.value.trim()]));
 }
 if(t==='effects'){
  const fields=el('fields'),cfg=sponsorCatalog.config,ref=cfg.defaultLanguage,key=nameKey(t,duplicate?{...r,code:r.sourceCode}:r);
  const values=(editing||duplicate)?sponsorCatalog.rows.find(x=>x.key===key)?.values??{}:{};
  const identity=document.createElement('section');identity.className='record-grid effect-main';
  const names={},get=k=>fields.querySelector('[data-field='+k+']');
  nameInput.value=typeof values[ref]==='string'?values[ref]:'';nameInput.placeholder=ux('effect_name');nameLabel.firstChild.textContent=ux('effect_name')+' · '+cfg.languages.find(l=>l.code===ref).label;
  nameLabel.querySelector('button')?.remove();
  for(const l of cfg.languages){const input=l.code===ref?nameInput:document.createElement('input');input.maxLength=180;input.dataset.sponsorText='name_key';input.dataset.language=l.code;input.value=typeof values[l.code]==='string'?values[l.code]:'';names[l.code]=input;}
  identity.append(nameLabel);
  // The reference language stays on the main form; the common editor hosts the other languages.
  const translations=document.createElement('section');
  const extra={...names};extra[ref]=document.createElement('input');extra[ref].maxLength=180;extra[ref].value=nameInput.value;extra[ref].oninput=()=>{nameInput.value=extra[ref].value;};
  nameInput.addEventListener('input',()=>{extra[ref].value=nameInput.value;extra[ref].dispatchEvent(new Event('input',{bubbles:true}));});
  translations.append(translationFields(cfg,[{label:ux('name'),inputs:extra}],{language:contentLanguage.language,labels:{language:ux('language'),reference:ux('reference_language'),complete:ux('complete_languages')}}));
  for(const k of ['type','target','metric','reference_code','value','modality','duration','duration_condition_code'])identity.append(get(k));
  techTitle.textContent=ux('technical');techDetails.open=false;identity.append(techDetails);
  const preview=document.createElement('section');preview.className='effect-simulation-tab';
  // The actual simulation belongs to its tab panel, but remains outside the saved fields.
  fields.replaceChildren(identity,translations);
  const panel=el('effectPreview'),body=el('editor').querySelector('.dialog-body');panel.before(preview);preview.append(panel);
  geoTabs=recordTabs(fields,[['effect',ux('effect_configuration'),identity],['effect_names',ux('names_descriptions'),translations],['effect_test',ux('effect_simulation'),preview]],{label:ux('sections'),onChange:key=>{panel.hidden=key!=='effect_test';body.scrollTop=0;}});
  el('form').prepend(geoTabs.nav);
  geoBaseline=recordSignature(fields);geoTranslationBaseline=new Map([...fields.querySelectorAll('[data-sponsor-text]')].map(x=>[x.dataset.sponsorText+':'+x.dataset.language,duplicate?'':x.value.trim()]));
 }
 el('editor').classList.toggle('sp-editor',[...geography,'sponsors','items','objectives','events','effects','resolutions','conditions','triggers'].includes(t));
 if(['sponsors','items','objectives','events','resolutions','conditions','triggers'].includes(t)){
  const fields=el('fields');
  const groups=t==='conditions'?[['Identité',[]],['Cible et critère',['target','metric']],['Comparaison',['operator','value']]]:t==='triggers'?[['Identité',[]],['Déclenchement',['type']]]:t==='resolutions'?[['Identité',[]],['Méthode de tirage',['method','dice_sides']]]:t==='effects'?[['Identité',['type']],['Cible et valeur',['target','metric','reference_code','value']],['Modalité et durée',['modality','duration','duration_condition_code']]]:t==='events'?[['Identité',[]],['Déclenchement',['trigger_code','condition_code']],['Occurrence',['probability','cooldown_days']],['Résolution',['resolution_code']]]:t==='objectives'?[['Identité',['sponsor_code']],['Progression',['target','metric','period','period_matches']],['Récompenses',['reward_policy']]]:t==='items'?[['Identité',['kind']],['Description · EN / FR',['description_key']],['Visuels',['icon_file','illustration_file']],['Mécanique',['price','resolution_code']]]:[['Identité',[]],['Communication · EN / FR',['slogan_key','description_key']],['Implantation',['origin_destination_id','reach']],['Visuel',['logo_file']]];
  for(const [title,keys] of groups){const section=document.createElement('section');section.className='sp-editor-section';const h=document.createElement('h3');h.textContent=title;section.append(h);if(title==='Identité')section.append(nameLabel);for(const key of keys){const field=fields.querySelector('[data-field='+key+']');if(field)section.append(field);}fields.append(section);}
  fields.append(techDetails);
 }
 if(t==='resolutions'){resolutionPayload=await attachResolutionEditor({translate:translatedName,readTranslation:(key,language)=>{const row=sponsorCatalog?.rows.find(x=>x.key===key);const value=row?.values?.[language];return value?{source:language,text:value}:null;},labelFor,allowedRow,fields:el('fields'),panel:el('resolutionEditor'),api,record:r,duplicate,active:()=>n===epoch&&t===current,status});if(n!==epoch||t!==current)return;}
 if(t==='objectives'){objectivePayload=await attachObjectiveEditor({labelFor,allowedRow,fields:el('fields'),panel:el('objectiveEditor'),api,record:r,active:()=>n===epoch&&t===current,status});if(n!==epoch||t!==current)return;}
 showEditor();
 if(t==='events'){const payload=await attachEventEditor({translate:translatedName,configurationOnly:true,record:r,labelFor,allowedRow,fields:el('fields'),panel:el('eventEditor'),api,active:()=>n===epoch&&t===current,status});if(n!==epoch||t!==current)return;eventPayload=payload;}
 if(t==='items')await attachItemPreview({fields:el('fields'),panel:el('itemPreview'),api,record:r,active:()=>n===epoch&&t===current,status});
 if(t==='effects'){attachEffectEditor({form:el('form'),fields:el('fields'),panel:el('effectPreview'),api,status,active:()=>n===epoch&&t===current&&el('editor').open});el('effectPreview').hidden=geoTabs.active!=='effect_test';}
}
let simulatorRevision=0;
const simulator=el('eventSimulator'),simChoice=el('eventSimulatorChoice'),simPanel=el('eventEditor');
const simStatus=(message)=>{el('eventSimulatorStatus').textContent=message;};
async function loadEventSimulation(){
 const n=++simulatorRevision;simPanel.hidden=true;simStatus('');
 const record=records.find(r=>r.code===simChoice.value);
 if(!record)return;
 try{await attachEventEditor({translate:translatedName,simulationOnly:true,record,labelFor,allowedRow,fields:null,panel:simPanel,api,active:()=>simulator.open&&n===simulatorRevision,status:simStatus});}
 catch(e){if(simulator.open&&n===simulatorRevision)simStatus(e.message);}
}
el('eventSimulatorOpen').onclick=()=>{
 if(current!=='events')return;
 simChoice.replaceChildren(new Option('— Choisir un événement —',''));
 for(const r of records.filter(r=>!r.archived&&allowedRow(r)))simChoice.add(new Option(labelFor('events',r),r.code));
 simPanel.hidden=true;simStatus('');simulator.showModal();
 if(simChoice.options.length===2){simChoice.selectedIndex=1;loadEventSimulation();}
};
simChoice.onchange=loadEventSimulation;
el('eventSimulatorClose').onclick=el('eventSimulatorDone').onclick=()=>simulator.close();
simulator.addEventListener('close',()=>{simulatorRevision++;simPanel.hidden=true;});
el('search').oninput=()=>render();el('new').onclick=()=>edit().catch(e=>status(e.message,true));el('cancel').onclick=cancelEditor;
el('form').onsubmit=async e=>{
 e.preventDefault();if(busy)return;const t=current,old=editing;if(compactEditor(t)&&revealInvalid(el('form'),geoTabs))return;
 if(old&&shared&&!confirm('Confirmer la modification de cette donnée partagée ?'))return;
 busy=true;const submit=el('form').querySelector('[type=submit]');submit.disabled=true;
 try{
  const data={};for(const input of el('fields').querySelectorAll('input[name],select[name]')){
   const f=config[t].fields[input.name];let v=input.disabled&&f?.optional?'':input.value;
   if(f?.optional&&v==='')v=null;
   else if(f?.kind==='scalar'){if(input.dataset.scalar==='number')v=Number(v);else if(input.dataset.scalar==='boolean'){if(!['true','false'].includes(v))throw Error('Valeur booléenne : saisir true ou false.');v=v==='true';}}
   else if(['integer','percent'].includes(f?.kind))v=Number(v);
   data[input.name]=v;
  }
  if(t==='resolutions'){if(!resolutionPayload)throw Error('Éditeur non prêt');if(old&&!shared&&!confirm('Confirmer la modification de la résolution et de ses résultats ?'))return;const payload=resolutionPayload();const code=payload.resolution.code;
   const name=el('businessName')?.value.trim();
   const texts=[...resolutionPayload.translations(),...(name?[{key:nameKey(t,{code}),language:'en',value:name}]:[])];
   await api('/api/mechanics/resolutions'+(old?'/'+old:''),old?'PUT':'POST',payload,!!old);
   editing=code;const codeField=el('fields').querySelector('[name=code]');if(codeField)codeField.readOnly=true;
   try{for(const text of texts){const p=await api('/api/localization/catalog');if(p.rows.find(x=>x.key===text.key)?.values[text.language]!==text.value)await api('/api/localization','POST',{...text,revision:p.revision,operation:'set'});}if(texts.length)await contentLanguage.refresh();}
   catch(e){status('Résolution enregistrée ; traductions non sauvegardées : '+e.message+' — réessayez sans recréer la résolution.',true);return;}
   if(current===t){closeEditor();await load();status('Enregistré');}return;}
  else if(t==='objectives'){if(!objectivePayload)throw Error('Éditeur non prêt');if(old&&!shared&&!confirm('Confirmer la modification de l’objectif et de ses paliers ?'))return;await api('/api/mechanics/objectives'+(old?'/'+old:''),old?'PUT':'POST',{...objectivePayload(),objective:data},!!old);}
  else if(t==='events'){if(!eventPayload)throw Error('Éditeur non prêt');await api(endpoint(t)+(old?'/'+old:''),old?'PUT':'POST',{...data,systematic_effects:eventPayload()},old&&shared);}
  else await api(endpoint(t)+(old?'/'+old:''),old?'PUT':'POST',data,old&&shared);
  if(current===t&&compactEditor(t)){
   // The SQL record has been saved. Keep the dialog and pending text edits available
   // if a subsequent independent JSON dictionary update fails.
   editing=data.code;el('fields').querySelector('[name=code]').readOnly=true;
   const translationKey=t==='effects'?nameKey(t,data):data.name_key;
   const pending=[...el('fields').querySelectorAll('[data-sponsor-text]')].filter(x=>(x.dataset.sponsorText==='name_key'?translationKey:data[x.dataset.sponsorText])&&x.value.trim()&&geoTranslationBaseline.get(x.dataset.sponsorText+':'+x.dataset.language)!==x.value.trim());
   try{for(const x of pending){const key=x.dataset.sponsorText==='name_key'?translationKey:data[x.dataset.sponsorText],language=x.dataset.language,value=x.value.trim(),p=await api('/api/localization/catalog');if(p.rows.find(r=>r.key===key)?.values[language]!==value)await api('/api/localization','POST',{key,language,value,revision:p.revision,operation:'set'});geoTranslationBaseline.set(x.dataset.sponsorText+':'+language,value);}if(pending.length)await contentLanguage.refresh();}
   catch(e){status(ux('partial_save')+' : '+e.message,true);return;}
   const scroll=el('referenceArea').querySelector('.table-wrap'),top=scroll.scrollTop;closeEditor();await load(true);scroll.scrollTop=top;status(ux('saved'));return;
  }
  if(current===t){const name=el('businessName')?.value.trim();const key=data.name_key??nameKey(t,data);const texts=[...(t==='resolutions'?resolutionPayload?.translations?.()??[]:[]),...(!geography.includes(t)&&name?[{key,language:'en',value:name}]:[]),...Array.from(el('fields').querySelectorAll('[data-sponsor-text]')).filter(x=>data[x.dataset.sponsorText]&&x.value.trim()&&(!geography.includes(t)||geoTranslationBaseline.get(x.dataset.sponsorText+':'+x.dataset.language)!==x.value.trim())).map(x=>({key:data[x.dataset.sponsorText],language:x.dataset.language,value:x.value.trim()}))];const scroll=el('referenceArea').querySelector('.table-wrap');const top=scroll.scrollTop;closeEditor();await load(geography.includes(t));if(geography.includes(t))scroll.scrollTop=top;if(texts.length){try{for(const text of texts){const p=await api('/api/localization/catalog');if(p.rows.find(x=>x.key===text.key)?.values[text.language]!==text.value)await api('/api/localization','POST',{...text,revision:p.revision,operation:'set'});}await contentLanguage.refresh();}catch(e){status('Fiche enregistrée ; certaines traductions non sauvegardées : '+e.message,true);return;}}status('Enregistré');}
 }catch(e){status(e.message,true);if(old&&current===t){try{showDependencies(await api(endpoint(t)+'/'+old+'/dependencies'));}catch{}}}
 finally{busy=false;submit.disabled=false;}
};
el('technicalMode').onchange=()=>{technical=el('technicalMode').checked;render();makeFilters();};el('qualificationMode').onchange=()=>{qualification=el('qualificationMode').checked;makeFilters();render();};
try{({config,domain,token}=await api('/api/config'));qualification=location.port!=='55434'&&document.querySelector('header span').textContent.includes('QUALIFICATION');el('qualificationMode').checked=qualification;for(const [t,d] of Object.entries(config)){const b=button(d.label,()=>choose(t));b.dataset.table=t;b.disabled=true;const group=geography.includes(t)?'geography':['effects','resolutions','conditions','triggers'].includes(t)?'mechanics':'catalogue';el('nav-'+group).append(b);}el('mechanicsEffects').onclick=()=>choose('effects').catch(e=>status(e.message,true));el('mechanicsResolutions').onclick=()=>choose('resolutions').catch(e=>status(e.message,true));el('mechanicsEvents').onclick=()=>choose('events').catch(e=>status(e.message,true));el('mechanicsObjectives').onclick=()=>choose('objectives').catch(e=>status(e.message,true));attachLaboratory({panel:el('laboratory'),api,status,contentLanguage});el('labOpen').onclick=()=>{if(busy)return;if(!leaveOverview())return;epoch++;el('localization').hidden=true;el('referenceArea').hidden=true;sponsorView.render([],false);el('laboratory').hidden=false;el('title').textContent='Laboratoire commun';status('');for(const b of el('nav').querySelectorAll('button[data-table]'))b.setAttribute('aria-current','false');};openLocalization=attachLocalization({panel:el('localization'),api,status,onChanged:()=>contentLanguage.refresh()});el('locOpen').onclick=()=>showLocalization().catch(e=>status(e.message,true));placeEditor=attachPlaces({panel:el('placeArea'),api,contentLanguage,status,openTranslations:key=>showLocalization(key),allowedRow});
for(const [id,kind] of [['placeTypesOpen','place_types'],['placeTemplatesOpen','place_templates'],['placesOpen','places']])el(id).onclick=()=>openPlaces(kind).catch(e=>status(e.message,true));
await contentLanguage.refresh().catch(e=>status(e.message,true));overview=attachOverview({panel:el('overview'),api,config,allowedRow,incomplete,choose,openTranslations:()=>showLocalization().catch(e=>status(e.message,true)),openLab:()=>el('labOpen').click()});el('overviewOpen').onclick=()=>showOverview();await showOverview();illustrationOpen.disabled=false;populationOpen.disabled=false;}catch(e){status(e.message,true);}

async function showOverview(){if(!recruitment.leave())return;el('recruitmentOpen').setAttribute('aria-current','false');if(busy||!injuryEditor.leave()||!raceEditor.leave()||!playerEditor.leave()||placeEditor&&!placeEditor.leave())return;hideIllustrations();epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);el('overview').hidden=false;el('title').textContent='Vue d’ensemble';status('');for(const b of el('nav').querySelectorAll('button[data-table]'))b.setAttribute('aria-current','false');el('overviewOpen').setAttribute('aria-current','true');await overview.show();}
async function showLocalization(key=''){if(busy)return;if(!leaveOverview())return;epoch++;closeEditor();el('referenceArea').hidden=true;sponsorView.render([],false);el('laboratory').hidden=true;el('localization').hidden=false;el('title').textContent='Localisation';status('');for(const b of el('nav').querySelectorAll('button[data-table]'))b.setAttribute('aria-current','false');await openLocalization(key,contentLanguage.language);}
contentLanguage.subscribe(()=>{injuryEditor.languageChanged();raceEditor.languageChanged();playerEditor.languageChanged();if(placeEditor){const label=k=>contentLanguage.label('place_ui.'+k);el('placesNavTitle').textContent=label('title');el('placesNavTitle').title=label('title');el('placesNavTitle').setAttribute('aria-label',label('title'));el('placeTypesOpen').textContent=label('types');el('placeTemplatesOpen').textContent=label('templates');el('placesOpen').textContent=label('places');placeEditor.languageChanged();}render();const input=el('fields').querySelector('[name=name_key]');const hint=el('fields').querySelector('[data-translation-hint]');if(input&&hint)hint.textContent=translatedName(input.value);for(const opt of el('fields').querySelectorAll('option[data-name-key]'))opt.textContent=translatedName(opt.dataset.nameKey)+' · '+opt.value;});
function closeCsv(){clearCsvDownload(el('csvDownload'));csvPlan=null;el('csvPanel').hidden=true;el('csvConfirm').disabled=true;el('csvFile').value='';}
function download(text,name){publishCsvDownload(text,name,el('csvDownload'));status('CSV prêt : '+name+' — lien de téléchargement disponible.');}
async function exportServer(action){
 if(busy||!current)return;const t=current;const host=el('csvDownload');clearCsvDownload(host);host.textContent='Préparation du CSV…';host.hidden=false;status('Préparation du CSV…');
 const blob=await api('/api/csv/'+t+'/'+action,'GET',undefined,false,'blob');
 if(current===t&&!el('referenceArea').hidden)download(blob,t+(action==='template'?'_modele':'')+'.csv');
}
// Install all CSV handlers even after initialization. Keep synchronous clicks
// synchronous (browser download activation) and report async failures too.
function guarded(action){
 return (...args)=>{
  const failure=e=>{
   const message=e?.message??String(e);
   const host=el('csvDownload');clearCsvDownload(host);
   host.textContent='Opération CSV impossible : '+message;host.hidden=false;
   status(message,true);
  };
  try{return Promise.resolve(action(...args)).catch(failure);}catch(e){failure(e);return Promise.resolve();}
 };
}
el('csvTemplate').onclick=guarded(()=>exportServer('template'));
el('csvAll').onclick=guarded(()=>exportServer('export'));
el('csvFiltered').onclick=guarded(()=>{
 if(busy||!current)return;
 const text=encodeReferenceCsv(config[current].fields,visibleRows);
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

async function openPlaces(kind){
 if(busy)return;
 if(!leaveOverview())return;epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;sponsorView.render([],false);el('laboratory').hidden=true;el('localization').hidden=true;
 for(const b of el('nav').querySelectorAll('button[data-table]'))b.setAttribute('aria-current','false');
 el('title').textContent=contentLanguage.label('place_ui.'+(kind==='place_types'?'types':kind==='place_templates'?'templates':'places'));
 el('placeArea').hidden=false;status('');await placeEditor.open(kind);
}

el('playersOpen').onclick=async()=>{if(busy||!leaveOverview())return;epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);for(const b of el('nav').querySelectorAll('button'))b.setAttribute('aria-current','false');el('playersOpen').setAttribute('aria-current','true');el('title').textContent='Joueurs';status('');await playerEditor.open();};

el('racesOpen').onclick=async()=>{if(busy||!leaveOverview())return;epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);for(const b of el('nav').querySelectorAll('button'))b.setAttribute('aria-current','false');el('racesOpen').setAttribute('aria-current','true');el('title').textContent='Races';status('');await raceEditor.open();};
el('injuriesOpen').onclick=async()=>{if(busy||!leaveOverview())return;epoch++;closeEditor();closeCsv();el('referenceArea').hidden=true;el('laboratory').hidden=true;el('localization').hidden=true;sponsorView.render([],false);for(const b of el('nav').querySelectorAll('button'))b.setAttribute('aria-current','false');el('injuriesOpen').setAttribute('aria-current','true');el('title').textContent='Blessures';status('');await injuryEditor.open();};

for(const b of el('nav').querySelectorAll('button[data-table]'))b.disabled=false;
