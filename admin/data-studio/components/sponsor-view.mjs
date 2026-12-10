// Catalogue visuel partagé : présentation et sélection, sans mutation métier.
export function referenceImage(table,record,variant='icon'){
 const primary=table==='sponsors'?record.logo_file:variant==='illustration'?record.illustration_file:record.icon_file;
 const fallback=table==='items'&&variant==='illustration'&&record.icon_file!==primary?record.icon_file:null;
 const name=primary||fallback;
 const label=table==='sponsors'?'logo':variant==='illustration'?'illustration':'icône';
 const box=document.createElement('span');box.className='sp-logo';
 const placeholder=document.createElement('span');placeholder.textContent=name?'Aperçu indisponible':'Sans '+label;
 box.append(placeholder);box.dataset.imageSource='missing';
 if(name){
  const img=document.createElement('img');img.alt='';img.loading='eager';img.hidden=true;
  let usingFallback=!primary&&!!fallback;
  const url=file=>'/api/image-files/'+table+'/'+encodeURIComponent(file)+'/preview';
  img.onload=()=>{img.hidden=false;placeholder.hidden=true;box.dataset.imageSource=usingFallback?'icon-fallback':label;box.title=usingFallback?'Illustration remplacée par l’icône':label;};
  img.onerror=()=>{if(fallback&&!usingFallback){usingFallback=true;img.src=url(fallback);return;}img.hidden=true;placeholder.hidden=false;box.dataset.imageSource='unavailable';};
  img.src=url(name);box.append(img);
 }
 return box;
}
export const sponsorLogo=record=>referenceImage('sponsors',record);
export function createSponsorView({area,table,api,labelFor,fieldDisplay,incomplete,edit,button,status}){
 const toolbar=document.createElement('div');toolbar.className='sp-view-toolbar';toolbar.hidden=true;
 const layout=document.createElement('div');layout.className='sp-workspace';table.before(layout);layout.append(table);
 const gallery=document.createElement('div');gallery.className='sp-gallery';gallery.hidden=true;layout.append(gallery);
 const inspector=document.createElement('section');inspector.className='sp-inspector';inspector.hidden=true;inspector.setAttribute('aria-label','Inspecteur du sponsor');layout.append(inspector);
 const count=document.createElement('span');count.className='hint';
 let mode='table',selected=null,rows=[],generation=0,active=false,origin=null,kind='sponsors';
 const modes={sponsors:'table',items:'table'};
 const isItem=()=>kind==='items';
 const isObjective=()=>kind==='objectives';
 const isEvent=()=>kind==='events';
 const isEffect=()=>kind==='effects';
 const isResolution=()=>kind==='resolutions';
 const isCondition=()=>kind==='conditions';
 const isTrigger=()=>kind==='triggers';
 const visual=()=>kind==='sponsors'||isItem();
 const entity=()=>isCondition()?'Condition':isTrigger()?'Déclencheur':isResolution()?'Résolution':isEffect()?'Effet':isEvent()?'Événement':isObjective()?'Objectif':isItem()?'Objet':'Sponsor';
 const image=(r,variant)=>referenceImage(kind,r,variant);
 const summary=r=>isItem()?fieldDisplay(r.kind,{choices:true},'kind')+' · Prix : '+(r.price??'Non renseigné'):fieldDisplay(r.slogan_key,null,'slogan_key')||'Slogan non renseigné';
 const list=button('Catalogue',()=>{mode=modes[kind]='table';paint();});
 const cards=button('Galerie',()=>{mode=modes[kind]='gallery';paint();});
 toolbar.append(list,cards,count);layout.before(toolbar);
 function text(tag,value){const node=document.createElement(tag);node.textContent=value;return node;}
 function select(r){origin=document.activeElement;selected=r.code;paint();inspect(r);const close=inspector.querySelector('button');close?.focus();}
 function paint(){
  cards.hidden=!visual();list.hidden=!visual();
  table.hidden=active&&mode==='gallery'&&visual();gallery.hidden=!active||mode!=='gallery';
  list.setAttribute('aria-pressed',String(mode==='table'));cards.setAttribute('aria-pressed',String(mode==='gallery'));
  count.textContent=rows.length+' '+entity().toLowerCase()+'(s)';
  for(const row of table.querySelectorAll('tr[data-sponsor-code]'))row.classList.toggle('sp-selected',row.dataset.sponsorCode===selected);
  gallery.replaceChildren();
  if(!active||mode!=='gallery')return;
  for(const r of rows){
   const b=button('',()=>select(r));b.className='sp-card secondary';b.dataset.sponsorCode=r.code;b.setAttribute('aria-pressed',String(selected===r.code));
   b.append(image(r,isItem()?'illustration':'icon'),text('strong',labelFor(kind,r)),text('span',summary(r)),text('small',incomplete(kind,r)?'Informations manquantes':'Informations renseignées'));gallery.append(b);
  }
  if(!rows.length)gallery.append(text('p','Aucun '+entity().toLowerCase()+' à afficher.'));
 }
 async function inspect(r){
  const ticket=++generation;inspector.hidden=false;inspector.replaceChildren();
  const heading=document.createElement('div');heading.className='sp-inspector-heading';
  heading.append(text('h2',entity()),button('Fermer',()=>{const code=selected;selected=null;generation++;inspector.hidden=true;paint();const target=origin?.isConnected&&!origin.closest('[hidden]')?origin:[...(mode==='gallery'?gallery.querySelectorAll('button'):table.querySelectorAll('.sp-name'))].find(b=>b.dataset.sponsorCode===code);(target??list).focus();}));
  inspector.setAttribute('aria-label','Inspecteur · '+entity());
  inspector.append(heading);if(visual())inspector.append(image(r,isItem()?'illustration':'icon'));inspector.append(text('h3',labelFor(kind,r)));
  if(isItem()){const visuals=document.createElement('div');visuals.className='sp-item-icon';visuals.append(image(r,'icon'),text('span','Icône'));inspector.append(visuals);}
  const dl=document.createElement('dl');
  const fields=isCondition()?[['Cible',fieldDisplay(r.target,{choices:true},'target')],['Critère',fieldDisplay(r.metric,null,'metric')],['Opérateur',fieldDisplay(r.operator,{choices:true},'operator')],['Valeur',typeof r.value==='boolean'?(r.value?'Oui':'Non'):r.value],['Statut',r.archived?'Archivée · à corriger':'Active'],['Code',r.code]]:isTrigger()?[['Type',fieldDisplay(r.type,{choices:true},'type')],['Code',r.code]]:isResolution()?[['Méthode',fieldDisplay(r.method,{choices:true},'method')],['Nombre de faces',r.method==='dice'?r.dice_sides:'Non applicable'],['Code',r.code]]:isEffect()?[['Type',fieldDisplay(r.type,{choices:true},'type')],['Cible',fieldDisplay(r.target,{choices:true},'target')],['Statistique',r.metric?fieldDisplay(r.metric,null,'metric'):null],['Référence',r.reference_code],['Valeur',r.value],['Modalité',fieldDisplay(r.modality,{choices:true},'modality')],['Durée',r.duration],['Condition de durée',r.duration_condition_code?fieldDisplay(r.duration_condition_code,{relation:'conditions'},'duration_condition_code'):null],['Code',r.code]]:isEvent()?[['Déclencheur',fieldDisplay(r.trigger_code,{relation:'triggers'},'trigger_code')],['Condition',r.condition_code?fieldDisplay(r.condition_code,{relation:'conditions'},'condition_code'):'Aucune condition'],['Probabilité',r.probability==null?null:new Intl.NumberFormat('fr-FR',{style:'percent',maximumFractionDigits:4}).format(Number(r.probability)/100)],['Carence',r.cooldown_days==null?null:r.cooldown_days+' jour(s)'],['Résolution',fieldDisplay(r.resolution_code,{relation:'resolutions'},'resolution_code')],['Code',r.code]]:isObjective()?[['Sponsor',fieldDisplay(r.sponsor_code,{relation:'sponsors'},'sponsor_code')],['Cible',fieldDisplay(r.target,{choices:true},'target')],['Indicateur',fieldDisplay(r.metric,null,'metric')],['Période',fieldDisplay(r.period,{choices:true},'period')],['Nombre de matchs',r.period_matches],['Politique de récompense',fieldDisplay(r.reward_policy,{choices:true},'reward_policy')],['Code',r.code]]:isItem()?[['Type',fieldDisplay(r.kind,{choices:true},'kind')],['Prix',r.price],['Résolution',fieldDisplay(r.resolution_code,{relation:'resolutions'},'resolution_code')],['Icône',r.icon_file],['Illustration',r.illustration_file],['Code',r.code]]:[['Slogan',fieldDisplay(r.slogan_key,null,'slogan_key')],['Description',fieldDisplay(r.description_key,null,'description_key')],['Origine',fieldDisplay(r.origin_destination_id,{kind:'destination'},'origin_destination_id')],['Rayonnement',fieldDisplay(r.reach,{choices:true},'reach')],['Complétude',incomplete('sponsors',r)?'Informations manquantes':'Informations renseignées'],['Code',r.code]];
  for(const [label,value] of fields){
   dl.append(text('dt',label),text('dd',value===null||value===undefined||value===''?'Non renseigné':String(value)));
  }
  inspector.append(dl,button('Modifier',()=>edit(r)),button('Dupliquer',()=>edit({...r,sourceCode:r.code,code:''},true)));
  if(isItem())inspector.append(button('Tester l’objet',async()=>{await edit(r);document.getElementById('itemPreview')?.scrollIntoView({block:'start'});}));
  if(isEffect())inspector.append(button('Tester l’effet',async()=>{await edit(r);document.getElementById('effectPreview')?.scrollIntoView({block:'start'});}));
  if(isEvent())inspector.append(button('Tester l’événement',async()=>{await edit(r);document.getElementById('eventEditor')?.scrollIntoView({block:'start'});}));
  if(isResolution()){
   inspector.append(button('Tester la résolution',async()=>{await edit(r);document.getElementById('resolutionEditor')?.scrollIntoView({block:'start'});}));
   const outcomes=text('div','Chargement des résultats…');outcomes.className='sp-objective-tiers';inspector.append(text('h3','Résultats et effets ordonnés'),outcomes);
   api('/api/mechanics/resolutions/'+encodeURIComponent(r.code)).then(data=>{if(ticket!==generation||!active)return;outcomes.replaceChildren();if(!data.outcomes.length)outcomes.append(text('p','Aucun résultat renseigné.'));for(const [i,o] of data.outcomes.entries()){const line=document.createElement('div');line.className='sp-tier sp-resolution-outcome';line.append(text('strong',r.method==='dice'?'Face '+o.face:r.method==='weighted'?'Résultat '+(i+1)+' · Poids '+o.weight:'Résultat unique'),text('small',o.code));const ordered=document.createElement('ol');for(const code of o.effects??[])ordered.append(text('li',fieldDisplay(code,{relation:'effects'},'effect_code')));if(ordered.children.length)line.append(ordered);else line.append(text('p','Aucun effet'));outcomes.append(line);}}).catch(e=>{if(ticket===generation)outcomes.textContent='Résultats indisponibles : '+e.message;});
  }
  if(isObjective()){
   inspector.append(button('Tester l’objectif',async()=>{await edit(r);document.getElementById('objectiveEditor')?.scrollIntoView({block:'start'});}));
   const tiers=text('div','Chargement des paliers…');tiers.className='sp-objective-tiers';inspector.append(text('h3','Paliers et récompenses'),tiers);
   api('/api/mechanics/objectives/'+encodeURIComponent(r.code)).then(data=>{if(ticket!==generation||!active)return;tiers.replaceChildren();if(!data.rewards.length)tiers.append(text('p','Aucun palier renseigné.'));for(const reward of data.rewards){const line=document.createElement('div');line.className='sp-tier';line.append(text('strong','Seuil '+reward.threshold),text('span',reward.effect_code));tiers.append(line);}}).catch(e=>{if(ticket===generation)tiers.textContent='Paliers indisponibles : '+e.message;});
  }
  const relations=text('div','Chargement des relations…');relations.className='sp-relations';inspector.append(text('h3','Relations directes'),relations);
  try{
   const groups=await api('/api/references/'+kind+'/'+encodeURIComponent(r.code)+'/dependencies');
   if(ticket!==generation||!active)return;
   relations.replaceChildren();
   if(!groups.length)relations.append(text('p','Aucune dépendance directe détectée.'));
   for(const g of groups)relations.append(text('p',g.label+' : '+g.codes.join(', ')+(g.truncated?' …':'')));
  }catch(e){if(ticket===generation)relations.textContent='Relations indisponibles : '+e.message;}
 }
 return {select,render(next,enabled,tableKind='sponsors'){
  if(kind!==tableKind){selected=null;generation++;inspector.hidden=true;kind=tableKind;mode=modes[kind]??'table';}
  active=enabled;rows=enabled?next:[];
  toolbar.hidden=!enabled;layout.classList.toggle('sp-active',enabled);
  if(!enabled||!rows.some(r=>r.code===selected)){selected=null;generation++;inspector.hidden=true;}
  else if(!inspector.hidden)inspect(rows.find(r=>r.code===selected));
  paint();
 }};
}
