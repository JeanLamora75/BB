import {openPlayerGeneration} from './player-generation.mjs';
import {modes,modeLabels,storedMode,transition,incomplete} from './portrait-modes.mjs';
import {appearanceRevision} from './portrait-revision.mjs';
const groups={
 'Identité':['first_name','last_name','nickname','gender','age','birthplace_id','height_cm','weight_kg'],
 'Profil sportif':['race_id','position_id','profile_id','ma','st','ag','av','skills'],
 'Santé':['fatigue','morale','injury_code','injury_until','niggling_injuries'],
 'Carrière':['team_id','is_captain','status','player_type'],
 'Économie':['value','salary'],
 'Statistiques':'xp reputation matches_played touchdowns completions interceptions casualties mvp_awards knockouts kills catches ejections'.split(' '),
 'Portrait':['portrait_path','portrait_config']
};
const labels={club_situation:'Club / Situation',situation:'Situation sportive',first_name:'Prénom',last_name:'Nom',nickname:'Surnom',gender:'Sexe',age:'Âge',birthplace_id:'Lieu de naissance',height_cm:'Taille (cm)',weight_kg:'Poids (kg)',race_id:'Race',position_id:'Poste',profile_id:'Profil',ma:'MA',st:'ST',ag:'AG',av:'AV',skills:'Compétences',fatigue:'Fatigue',morale:'Moral',injury_code:'Blessure',injury_until:'Fin de blessure (ISO)',niggling_injuries:'Blessures persistantes',team_id:'Équipe',is_captain:'Capitaine',status:'Statut',player_type:'Type',value:'Valeur',salary:'Salaire',xp:'SPP',reputation:'Réputation',matches_played:'Matchs',touchdowns:'Touchdowns',completions:'Passes réussies',interceptions:'Interceptions',casualties:'Sorties',mvp_awards:'MVP',knockouts:'KO',kills:'Joueurs tués',catches:'Réceptions',ejections:'Expulsions',portrait_path:'Chemin du portrait',portrait_config:'Configuration du portrait',id:'UUID',created_at:'Création',updated_at:'Modification'};
const required='first_name gender age race_id position_id ma st ag av value'.split(' ');
const positive='age height_cm weight_kg ma st ag av'.split(' ');
const counters=['fatigue','niggling_injuries',...groups.Statistiques];
const numeric=[...positive,...counters,'value','salary','morale'];
const relation={race_id:'races',position_id:'positions',profile_id:'profiles',injury_code:'injuries',birthplace_id:'destinations',skills:'skills'};
const locked=['team_id','is_captain','id','created_at','updated_at'];
const careerLabels={beginner:'Débutant',experienced:'Expérimenté',veteran:'Vétéran',rising_star:'Étoile montante',star:'Star',superstar:'Superstar',legend:'Légende'};
const reputationLabel=n=>Number.isInteger(n)&&n>=0&&n<=100?['Inconnu','Connu localement','Reconnu','Célèbre','Icône'][Math.min(4,Math.floor(n/20))]:'—';
const statuses={active:'Actif',retired:'Retraité',dead:'Décédé'};
const types={regular:'Régulier',mercenary:'Mercenaire',star_player:'Star Player',journeyman:'Journalier'};
const defaultCols=['first_name','race_id','position_id','club_situation','ma','st','ag','av','xp','fatigue','morale','value','status'];
const h=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,action,secondary=false)=>{const e=h('button',text,secondary?'secondary':'');e.type='button';e.onclick=action;return e;};
const field=(label,control)=>{const e=h('label');e.append(h('span',label),control);return e;};
export function attachPlayers({panel,api:transport,contentLanguage}){
 let sessionInvalid=false;
 const api=async(path,method='GET',data,confirmed=false,format='json',signal)=>{
  const protectedRoute=/^\/api\/(?:v1\/players\/|portrait-library\/|portrait-workshop\/|players\/[^/]+\/portrait-history)/.test(path)||(/^\/api\/players(?:\/|$)/.test(path)&&method!=='GET');
  if(!protectedRoute)return transport(path,method,data,confirmed,format,signal);
  if(sessionInvalid)throw Object.assign(Error('Session administrative invalide'),{status:403});
  const response=await transport(path,method,data,confirmed,'response',signal);
  if([401,403].includes(response.status))invalidateSession();
  if(sessionInvalid&&response.ok)throw Object.assign(Error('Session administrative invalide'),{status:403});
  if(format==='response')return response;
  if(response.ok&&format==='blob')return response.blob();
  const result=await response.json();if(!response.ok)throw Object.assign(Error(result.error??'Opération refusée'),{status:response.status});return result;
 };

 let portraitIntent='none',modeDialog=null;const jsonDrafts=new WeakMap(),previews=new WeakMap(),customSelections=new WeakMap();let previewActive=false,uncertainSave=false; let catalog,mode='list',record=null,draft={},tab='Identité',dirty=false,saving=false,serial=0,timer,advanced=false,technical=false;
 const query=new URLSearchParams({page:'1',limit:'25',sort:'first_name',dir:'asc'});
 let columns=defaultCols.slice();
 try{const p=JSON.parse(localStorage.getItem('bb.players.columns')||'null');if(Array.isArray(p)){columns=p.filter(k=>defaultCols.concat(['age','reputation','id','created_at','updated_at']).includes(k));if(localStorage.getItem('bb.players.columns.health.v1')!=='1'){const i=columns.indexOf('xp');const j=columns.indexOf('value');columns.splice(i>=0?i+1:j>=0?j:columns.length,0,...['fatigue','morale'].filter(k=>!columns.includes(k)));localStorage.setItem('bb.players.columns',JSON.stringify(columns));localStorage.setItem('bb.players.columns.health.v1','1');}}const n=localStorage.getItem('bb.players.limit');if(['25','50','100'].includes(n))query.set('limit',n);}catch{}
 try{if(localStorage.getItem('bb.players.columns.club.v1')!=='1'){if(!columns.includes('club_situation')){const i=columns.indexOf('position_id');columns.splice(i>=0?i+1:1,0,'club_situation');}localStorage.setItem('bb.players.columns',JSON.stringify(columns));localStorage.setItem('bb.players.columns.club.v1','1');}}catch{}
 if(!columns.includes('first_name'))columns.unshift('first_name');
 const msg=h('p');msg.setAttribute('role','status');
 const tr=(k,v)=>{if(v===null||v===undefined||v==='')return '—';if(k==='status')return statuses[v]??v;if(k==='player_type')return types[v]??v;if(relation[k]){const one=id=>{const e=catalog?.[relation[k]]?.find(x=>x.id===id);return e?.labels?.[contentLanguage.language]??e?.label??id;};return Array.isArray(v)?v.map(one).join(', '):one(v);}return typeof v==='object'?JSON.stringify(v):typeof v==='boolean'?(v?'Oui':'Non'):String(v);};
 const portraitDisposers=new Set();
 function closeModeDialog(){if(modeDialog){const d=modeDialog;modeDialog=null;d.close();d.remove();}}
 function invalidateSession(){
  if(sessionInvalid)return;sessionInvalid=true;serial++;clearTimeout(timer);clearPortraits();
  // Discard protected visual buffers, not the underlying in-memory form.
  previews.delete(draft);customSelections.delete(draft);
  for(const image of panel.querySelectorAll('img')){image.hidden=true;image.removeAttribute('src');}
  for(const control of panel.querySelectorAll('button,input,select,textarea'))control.disabled=true;
  const notice=h('p','Session administrative invalide. Les opérations protégées sont suspendues. Rétablissez la session native avant toute reprise.');notice.setAttribute('role','alert');
  panel.replaceChildren(notice,btn('Recharger la session',()=>{if(confirm('Le brouillon local ne sera pas restauré automatiquement. Recharger la session ?'))location.reload();},true));
 }
 function clearPortraits(){closeModeDialog();for(const dispose of portraitDisposers)dispose();portraitDisposers.clear();}
 function avatar(p,large=false){
  const face=h('span','●','players-avatar'+(large?' large':''));face.setAttribute('aria-label','Portrait non disponible');
  if(!p?.id)return face;
  const controller=new AbortController(),img=h('img'),status=h('span','Portrait en attente','players-portrait-status');
  if(large)status.setAttribute('role','status');
  const endpoint='/api/v1/players/'+encodeURIComponent(p.id)+'/portrait';
  let active=true,observer,dialog,started=false,retryTimer;
  const current=()=>active&&face.isConnected&&!panel.hidden;
  const ambiguous=p.portrait_config!=null&&p.portrait_path!=null;
  const setStatus=(label)=>{status.textContent=(ambiguous?'Sources ambiguës · ':'')+label;face.setAttribute('aria-label',status.textContent);face.title=status.textContent;};
  const dispose=()=>{active=false;clearTimeout(retryTimer);observer?.disconnect();controller.abort();if(dialog){dialog.close();dialog.remove();}};
  portraitDisposers.add(dispose);
  img.alt='Portrait de '+name(p);img.hidden=true;
  const slot=h('span','●');if(!large){slot.className='players-neutral-avatar';slot.textContent='';slot.setAttribute('aria-hidden','true');}face.replaceChildren(slot,img);setStatus('Portrait en attente');
  async function request(size){
   const response=await api(endpoint+'?size='+size+'&format=png','GET',undefined,false,'response',controller.signal);
   if(!response.ok)throw Object.assign(Error('Consultation impossible'),{status:response.status});
   const resolved=response.headers.get('X-BB-Portrait-Resolved'),state=response.headers.get('X-BB-Portrait-Status');
   const label=state==='fallback'&&resolved==='neutral'?'Substitut neutre N01':state==='ready'&&['custom','procedural'].includes(resolved)?(resolved==='custom'?'Portrait personnalisé disponible':'Portrait procédural disponible'):null;
   if(!label)throw Error('Réponse graphique non reconnue');
   const blob=await response.blob();if(blob.type!=='image/png')throw Error('Image invalide');
   return {blob,label,code:response.headers.get('X-BB-Portrait-Code')};
  }
  async function decode(target,blob){
   const url=URL.createObjectURL(blob);
   try{target.src=url;await target.decode();}finally{URL.revokeObjectURL(url);}
  }
  async function loadPortrait(attempt=0){
   if((started&&attempt===0)||!current())return;started=true;observer?.disconnect();
   try{const result=await request(large?256:128);if(!current())return;await decode(img,result.blob);if(!current())return;img.hidden=false;slot.hidden=true;setStatus(result.label);if(attempt<5&&['SERVICE_BUSY','RESOLUTION_TIMEOUT','RATE_LIMITED'].includes(result.code))retryTimer=setTimeout(()=>loadPortrait(attempt+1),1000*(attempt+1));}
   catch(error){if(current()){if(error.status===429&&attempt<5){retryTimer=setTimeout(()=>loadPortrait(attempt+1),1000*(attempt+1));return;}img.hidden=true;img.removeAttribute('src');slot.hidden=false;setStatus([401,403].includes(error.status)?'Consultation non autorisée':'Portrait indisponible');}}
  }
  if(large){
   const diagnostic=h('span','','players-portrait-status');diagnostic.setAttribute('role','status');
   const b=btn('Agrandir le portrait',async()=>{
    b.disabled=true;diagnostic.textContent='';
    try{const result=await request(512);if(!current())return;
     const full=h('img');full.alt=img.alt;full.className='players-full-portrait';await decode(full,result.blob);if(!current())return;
     dialog=h('dialog');dialog.setAttribute('aria-label','Portrait agrandi');full.title=result.label;dialog.append(full,btn('Fermer',()=>dialog.close(),true));
     dialog.addEventListener('close',()=>{dialog.remove();dialog=null;if(current()){b.disabled=false;b.focus();}},{once:true});document.body.append(dialog);dialog.showModal();
    }catch(error){if(current()){if([401,403].includes(error.status)){img.hidden=true;img.removeAttribute('src');slot.hidden=false;setStatus('Consultation non autorisée');diagnostic.textContent='Agrandissement non autorisé';}else diagnostic.textContent='Agrandissement indisponible';b.disabled=false;}}
   },true);face.append(b,diagnostic);
   queueMicrotask(loadPortrait);
  }else{
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>0))loadPortrait();});
   observer.observe(face);
  }
  return face;
 }
 const name=p=>[p.first_name,p.last_name].filter(Boolean).join(' ');
 const options=(k)=>relation[k]?(catalog[relation[k]]??[]).map(x=>[x.id,tr(k,x.id)]):Object.entries(k==='status'?statuses:types);
 function setQuery(k,v){if(v)query.set(k,v);else query.delete(k);query.set('page','1');clearTimeout(timer);timer=setTimeout(load,180);}
 function select(k,opts,val,change,blank='Tous'){const e=h('select');e.setAttribute('aria-label',labels[k]??k);if(blank!==null)e.append(new Option(blank,''));for(const [v,l] of opts)e.append(new Option(l,v));e.value=val??'';e.onchange=()=>change(e.value);return e;}
 function input(k,value,change,type='text'){const e=h('input');e.type=type;if(k==='q')e.placeholder='Rechercher un joueur…';e.value=value??'';e.setAttribute('aria-label',labels[k]??k);e.oninput=()=>change(e.value);return e;}
 function leave(){if(sessionInvalid){panel.hidden=true;return true;}if(saving||uncertainSave){msg.textContent='Résultat de sauvegarde à vérifier avant de quitter.';return false;}if(dirty&&!confirm('Abandonner les modifications non enregistrées ?'))return false;dirty=false;serial++;clearTimeout(timer);clearPortraits();panel.hidden=true;return true;}
 async function open(){panel.hidden=false;if(sessionInvalid)return;if(!catalog){try{catalog=await api('/api/players/catalog');catalog.destinations=await api('/api/destinations');}catch(e){panel.replaceChildren(h('p',e.message),btn('Réessayer',open));return;}}mode='list';renderList();}
 function newPlayer(){mode='new';record=null;portraitIntent='none';draft={status:'active',player_type:'regular',skills:[],...Object.fromEntries(counters.map(k=>[k,0]))};dirty=false;tab='Identité';msg.textContent='';renderDetail();}
 function renderList(){if(sessionInvalid)return;
  clearPortraits();panel.replaceChildren();const heading=h('div',undefined,'players-page-heading');const intro=h('div');intro.append(h('p','Sport / Joueurs','players-breadcrumb'),h('h2','Registre sportif'),h('p','Consultez et administrez les joueurs de BB.','players-muted'));heading.append(intro,btn('+ Nouveau joueur',newPlayer),btn('Générer des joueurs',()=>openPlayerGeneration({api,afterCommit:()=>{if(!sessionInvalid)renderList();}})));const filters=h('section',undefined,'players-filter-panel');const toolbar=h('div',undefined,'toolbar players-quick');
  toolbar.append(input('q',query.get('q'),v=>setQuery('q',v),'search'),...['race_id','position_id','status'].map(k=>select(k,options(k),query.get(k),v=>setQuery(k,v),'Tous · '+labels[k])));
  toolbar.append(select('situation',[['mercenary','Mercenaires'],['free','Libres'],['club','En club'],['retired','Retraités'],['dead','Décédés']],query.get('situation'),v=>setQuery('situation',v),'Toutes les situations'));
  toolbar.append(select('experience',catalog.career.ranks.map(id=>[id,careerLabels[id]??id]),query.get('experience'),v=>setQuery('experience',v),'Tous · Expérience'));
  const indicators=h('div',undefined,'players-indicators'),results=h('div'),paging=h('div',undefined,'toolbar');results.dataset.playersResults='';indicators.dataset.playersCounts='';paging.dataset.playersPaging='';
  const more=h('details',undefined,'players-disclosure');more.open=advanced;more.ontoggle=()=>advanced=more.open;more.append(h('summary','Filtres avancés'));const grid=h('div',undefined,'players-fields');
  for(const k of ['gender','profile_id','player_type','injury_code','birthplace_id'])grid.append(field(labels[k],k==='gender'?input(k,query.get(k),v=>setQuery(k,v)):select(k,options(k),query.get(k),v=>setQuery(k,v))));
  for(const k of numeric)for(const edge of ['min','max'])grid.append(field(labels[k]+' '+edge,input(k,query.get(k+'_'+edge),v=>setQuery(k+'_'+edge,v),'number')));
  const skills=h('select');skills.multiple=true;skills.setAttribute('aria-label','Compétences');for(const [v,l] of options('skills')){const o=new Option(l,v);o.selected=query.getAll('skill').includes(v);skills.append(o);}skills.onchange=()=>{query.delete('skill');for(const o of skills.selectedOptions)query.append('skill',o.value);query.set('page','1');load();};grid.append(field('Compétences (toutes)',skills),field('Portrait',select('portrait',[['yes','Présent'],['no','Absent']],query.get('portrait'),v=>setQuery('portrait',v))));more.append(grid);
  const prefs=h('details',undefined,'players-disclosure players-preferences');prefs.append(h('summary','Colonnes et mode technique'));const choices=h('div',undefined,'players-fields');for(const k of [...defaultCols,'age','reputation','id','created_at','updated_at']){const c=h('input');c.type='checkbox';c.checked=columns.includes(k);c.disabled=k==='first_name';c.onchange=()=>{columns=c.checked?[...columns,k]:columns.filter(x=>x!==k);try{localStorage.setItem('bb.players.columns',JSON.stringify(columns));}catch{}load();};choices.append(field(labels[k],c));}prefs.append(choices);
  const reset=btn('Réinitialiser les filtres',()=>{for(const k of [...query.keys()])if(!['limit','sort','dir'].includes(k))query.delete(k);query.set('page','1');renderList();},true);const controls=h('div',undefined,'players-filter-actions');controls.append(more,prefs,reset);filters.append(toolbar,controls);panel.append(heading,indicators,filters,msg,results,paging);load();
 }
 async function load(){
  if(mode!=='list'||panel.hidden)return;const n=++serial;msg.textContent='Chargement…';
  try{const data=await api('/api/players?'+query);if(n!==serial||mode!=='list'||panel.hidden)return;
   const indicators=panel.querySelector('[data-players-counts]'),results=panel.querySelector('[data-players-results]'),paging=panel.querySelector('[data-players-paging]');if(!results)return;
   indicators.replaceChildren(...Object.entries(data.counts).map(([k,v])=>{const e=h('div',undefined,'players-metric metric-'+k);const top=h('div',undefined,'players-metric-label');const mark=h('span',({total:'♟',active:'✓',retired:'−',dead:'×'})[k],'players-metric-icon');mark.setAttribute('aria-hidden','true');top.append(h('span',({total:'Total des joueurs',active:'Actifs',retired:'Retraités',dead:'Décédés'})[k]),mark);e.append(top,h('strong',new Intl.NumberFormat('fr-FR').format(v)));return e;}));
   clearPortraits();const table=h('table'),head=h('thead'),hr=h('tr');for(const k of columns){const th=h('th');th.setAttribute('aria-sort',query.get('sort')===k?(query.get('dir')==='asc'?'ascending':'descending'):'none');const b=btn((k==='first_name'?'Joueur':labels[k])+(query.get('sort')===k?(query.get('dir')==='asc'?' ↑':' ↓'):''),()=>{query.set('dir',query.get('sort')===k&&query.get('dir')==='asc'?'desc':'asc');query.set('sort',k);query.set('page','1');load();},true);b.className='sort';th.append(b);hr.append(th);}head.append(hr);table.append(head);const body=h('tbody');
   for(const p of data.rows){const row=h('tr');for(const k of columns){const td=h('td');if(k==='first_name'){const face=avatar(p);const identity=h('div',undefined,'players-row-identity');identity.append(face,btn(name(p),async()=>{try{record=await api('/api/players/'+p.id);draft={...record};portraitIntent=storedMode(record);mode='detail';tab='Identité';dirty=false;renderDetail();}catch(e){msg.textContent=e.message;}},true));td.append(identity);}else{td.textContent=tr(k,p[k]);if(k==='status')td.className='players-status-'+p.status;}row.append(td);}body.append(row);}table.append(body);const wrap=h('div',undefined,'table-wrap');wrap.append(table);
   if(data.rows.length)results.replaceChildren(wrap);else{const empty=h('section',undefined,'players-empty');const mark=h('span',data.counts.total?'⌕':'♟','players-empty-icon');mark.setAttribute('aria-hidden','true');empty.append(mark,h('h3',data.counts.total?'Aucun résultat':'Votre registre sportif est vide'),h('p',data.counts.total?'Modifiez vos critères pour retrouver les joueurs recherchés.':'Créez votre premier joueur pour commencer à constituer le registre sportif de BB.'));empty.append(data.counts.total?btn('Réinitialiser les filtres',()=>{for(const k of [...query.keys()])if(!['limit','sort','dir'].includes(k))query.delete(k);query.set('page','1');renderList();},true):btn('+ Créer mon premier joueur',newPlayer));results.replaceChildren(empty);}paging.hidden=data.counts.total===0;
   const pages=Math.max(1,Math.ceil(data.total/data.limit));if(data.page>pages){query.set('page',String(pages));return load();}const prev=btn('Précédent',()=>{query.set('page',String(data.page-1));load();},true),next=btn('Suivant',()=>{query.set('page',String(data.page+1));load();},true);prev.disabled=data.page<=1;next.disabled=data.page>=pages;
   paging.replaceChildren(prev,h('span',data.total+' résultats · '+data.page+'/'+pages),next,select('limit',[25,50,100].map(v=>[String(v),v+' par page']),String(data.limit),v=>{try{localStorage.setItem('bb.players.limit',v);}catch{}setQuery('limit',v);},null));msg.textContent='';
  }catch(e){if(n===serial){clearPortraits();msg.textContent=e.message;panel.querySelector('[data-players-results]')?.replaceChildren(btn('Réessayer',load,true));}}
 }
 function renderDetail(){if(sessionInvalid)return;
  const careerThresholds=catalog.career.thresholds;
  const careerRanks=catalog.career.ranks.map(id=>careerLabels[id]??id);
  const careerRank=xp=>Number.isSafeInteger(xp)&&xp>=0?careerRanks[careerThresholds.filter(t=>xp>=t).length]:'—';
  const editing=mode!=='detail';clearPortraits();panel.replaceChildren();const top=h('div',undefined,'players-heading');
  const identity=h('div',undefined,'players-detail-identity');identity.append(h('p','Sport / Joueurs / '+(editing?'Édition':'Fiche individuelle'),'players-breadcrumb'),h('h2',mode==='new'?'Nouveau joueur':name(record)),h('p',[tr('race_id',draft.race_id),tr('position_id',draft.position_id),tr('status',draft.status)].join(' · '),'players-muted'));const stats=h('div',undefined,'players-stat-grid');for(const k of ['ma','st','ag','av','xp','value']){const card=h('div',undefined,'players-stat');card.append(h('span',labels[k]),h('strong',k==='value'&&Number.isFinite(draft[k])?new Intl.NumberFormat('fr-FR').format(draft[k]):tr(k,draft[k])));stats.append(card);}identity.append(h('p',careerRank(draft.xp)+' · Réputation : '+reputationLabel(draft.reputation),'players-muted'),stats);if(!editing){const back=btn('← Retour au registre',()=>{mode='list';renderList();},true);back.className='players-career-back';identity.prepend(back);}top.append(avatar(record,true),identity);
  const tabs=h('div',undefined,'toolbar players-tabs');for(const t of Object.keys(groups)){const b=btn(t,()=>{tab=t;renderDetail();},t!==tab);b.setAttribute('aria-pressed',String(t===tab));tabs.append(b);}
  const fields=h('div',undefined,'players-fields players-detail-fields');const progress=h('p',undefined,'players-progress');const validRequired=k=>numeric.includes(k)?Number.isInteger(draft[k])&&(positive.includes(k)?draft[k]>0:draft[k]>=0):typeof draft[k]==='string'&&!!draft[k].trim();const refreshProgress=()=>progress.textContent=required.filter(validRequired).length+'/10 champs essentiels';
  function change(k,v){draft[k]=v;dirty=true;refreshProgress();if(['portrait_config','portrait_path','race_id','gender'].includes(k))updatePreview();}
  let updatePreview=()=>{};
  if(tab==='Portrait'){
   const atelier=h('section',undefined,'players-portrait-modes');
   atelier.append(h('h3','Modes de portrait'),h('p',record?'Mode enregistré : '+modeLabels[storedMode(record)]:'Aucun joueur enregistré'));
   const state=h('p','Mode du brouillon : '+modeLabels[portraitIntent]);state.setAttribute('role','status');
   if(editing)atelier.append(state);
   if(portraitIntent==='ambiguous'){
    atelier.append(h('p','Deux sources historiques présentes. Aucune priorité automatique.'));
    const historicalStatuses={};
    for(const [k,label] of [['portrait_config','Configuration procédurale'],['portrait_path','Référence personnalisée']]){
     const source=h('section'),status=h('p','Présente — validité non vérifiée');status.setAttribute('role','status');historicalStatuses[k]=status;
     source.append(h('h4',label),status,h('pre',tr(k,draft[k])));atelier.append(source);
    }
    if(record&&storedMode(record)==='ambiguous'){
     const note=h('p','Diagnostic des sources enregistrées uniquement ; disponibilité du rendu non vérifiée.');note.setAttribute('role','status');
     const controller=new AbortController();portraitDisposers.add(()=>controller.abort());
     const labels={absent:'Absente',unverified:'Présente — validité non vérifiée',invalid:'Source invalide',unavailable:'Ressource historique indisponible',denied:'Ressource non autorisée',not_homologated:'Catalogue non homologué',verified:'Source vérifiée — rendu non vérifié'};
     const verify=btn('Vérifier les sources historiques',async()=>{
      if(verify.disabled||saving)return;
      const id=record.id,revision=record.revision;
      const current=()=>!controller.signal.aborted&&atelier.isConnected&&!panel.hidden&&record?.id===id&&record?.revision===revision;
      verify.disabled=true;note.textContent='Vérification en cours…';
      for(const status of Object.values(historicalStatuses))status.textContent=labels.unverified;
      try{
       const response=await api('/api/players/'+id+'/portrait-history?revision='+encodeURIComponent(revision),'GET',undefined,false,'response',controller.signal);
       if(!current())return;
       if(!response.ok){note.textContent=response.status===403||response.status===401?'Diagnostic non autorisé':response.status===409?'Révision obsolète — rechargez la fiche':'Diagnostic indisponible';return;}
       const data=await response.json();if(!current())return;
       if(data.playerId!==id||data.revision!==revision){note.textContent='Diagnostic obsolète — rechargez la fiche';return;}
       historicalStatuses.portrait_config.textContent=labels[data.configuration?.status]??labels.unverified;
       historicalStatuses.portrait_path.textContent=labels[data.personalized?.status]??labels.unverified;
       note.textContent='Sources enregistrées vérifiées dans les limites indiquées ; disponibilité du rendu non vérifiée.';
      }catch{if(current())note.textContent='Diagnostic indisponible';}
      finally{if(current())verify.disabled=false;}
     },true);atelier.append(verify,note);
    }
   }
   if(editing){
    const choices=h('fieldset');choices.append(h('legend','Choisir le mode du brouillon'));
    const descriptions={none:'Aucune source active',procedural:'Configuration graphique native',custom:'Ressource permanente existante'};
    function restoreChoice(){for(const radio of choices.querySelectorAll('input'))radio.checked=radio.value===portraitIntent;}
    function choose(to){
     if(saving||modeDialog){restoreChoice();return;}
     const plan=transition(draft,portraitIntent,to);restoreChoice();if(!plan)return;
     const apply=()=>{Object.assign(draft,plan.fields);portraitIntent=plan.to;dirty=true;renderDetail();panel.querySelector('input[name="portrait-mode"]:checked')?.focus();};
     if(!plan.confirm){apply();return;}
     const d=h('dialog');modeDialog=d;d.setAttribute('aria-label','Confirmer le changement de mode');
     d.addEventListener('keydown',event=>{if(event.key!=='Tab')return;const buttons=[...d.querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;const first=buttons[0],last=buttons.at(-1),active=document.activeElement;if(event.shiftKey&&(active===first||!d.contains(active))){event.preventDefault();last.focus();}else if(!event.shiftKey&&(active===last||!d.contains(active))){event.preventDefault();first.focus();}});
     d.append(h('h3','Confirmer : '+modeLabels[portraitIntent]+' → '+modeLabels[to]+' ?'));
     if(plan.removeConfig)d.append(h('p','La configuration active sera retirée du brouillon.'));
     if(plan.removePath)d.append(h('p','La référence personnalisée sera dissociée. Le fichier original restera intact.'));
     d.append(h('p','Le portrait enregistré ne changera qu’après sauvegarde.'));
     let confirmed=false;
     const cancel=btn('Annuler le changement',()=>d.close(),true);cancel.autofocus=true;
     d.append(cancel,btn('Confirmer dans le brouillon',()=>{confirmed=true;d.close();}));
     d.addEventListener('close',()=>{if(modeDialog!==d)return;modeDialog=null;d.remove();if(confirmed)apply();else{restoreChoice();choices.querySelector('input:checked')?.focus();if(!choices.querySelector('input:checked'))choices.querySelector('input')?.focus();}},{once:true});
     document.body.append(d);d.showModal();
    }
    for(const m of modes){const radio=h('input');radio.type='radio';radio.name='portrait-mode';radio.value=m;radio.checked=portraitIntent===m;radio.onchange=()=>choose(m);choices.append(field(modeLabels[m]+' — '+descriptions[m],radio));}
    atelier.append(choices);
   }
   if(portraitIntent!=='ambiguous'){
    const diagnostic=h('p');diagnostic.setAttribute('role','status');
    const refresh=()=>diagnostic.textContent=incomplete(draft,portraitIntent)?'Mode incomplet : source requise avant enregistrement.':'';
    if(editing&&portraitIntent==='procedural'){
     const controller=new AbortController();portraitDisposers.add(()=>controller.abort());
     const race=draft.race_id,gender=draft.gender,activeDraft=draft;
     const current=()=>!controller.signal.aborted&&atelier.isConnected&&!panel.hidden&&draft===activeDraft&&draft.race_id===race&&draft.gender===gender&&portraitIntent==='procedural';
     const note=h('p','Catalogue : chargement…');note.setAttribute('role','status');
     const choices=h('div');const details=h('details');details.append(h('summary','JSON avancé'));
     const control=h('textarea');const serialized=()=>draft.portrait_config==null?'':typeof draft.portrait_config==='string'?draft.portrait_config:JSON.stringify(draft.portrait_config,null,2);
     control.value=jsonDrafts.get(draft)??serialized();let pending=false,meta=null;control.oninput=()=>{jsonDrafts.set(draft,control.value);dirty=true;sync();};
     const message=h('p');message.setAttribute('role','status');
     const previewState=previews.get(draft)??{blob:null,key:null};previews.set(draft,previewState);
     const snapshot=()=>JSON.stringify([draft.race_id,draft.gender,portraitIntent,draft.portrait_config]);
     const previewBox=h('section',undefined,'players-portrait-comparison');
     const savedBox=h('section'),draftBox=h('section');savedBox.append(h('h4','Portrait enregistré'),avatar(record,true));
     if(!record)savedBox.append(h('p','Aucun joueur enregistré'));
     const previewImg=h('img');previewImg.alt='Aperçu du brouillon';previewImg.width=256;previewImg.height=256;previewImg.hidden=true;
     const previewStatus=h('p','Aucun aperçu demandé');previewStatus.setAttribute('role','status');
     const previewButton=btn('Prévisualiser',async()=>{
      if(previewActive||saving||pending||!meta?.generationAllowed||!draft.portrait_config||jsonDrafts.has(draft))return;
      const key=snapshot(),config=structuredClone(draft.portrait_config);previewActive=true;previewStatus.textContent='Composition en cours…';sync();
      try{const result=await call('preview',{config});if(!current()||key!==snapshot()||saving)return;
       if(!result.ok||typeof result.png!=='string')throw Error('COMPOSITION_FAILED');
       const bytes=Uint8Array.from(atob(result.png),x=>x.charCodeAt(0));const blob=new Blob([bytes],{type:'image/png'});
       const bitmap=await createImageBitmap(blob);const valid=bitmap.width===256&&bitmap.height===256;bitmap.close();if(!valid)throw Error('COMPOSITION_FAILED');
       if(!current()||key!==snapshot()||saving)return;previewState.blob=blob;previewState.key=key;showPreview();
      }catch(e){if(current()&&key===snapshot()){if(e.message==='Session invalide'){previewState.blob=null;previewState.key=null;showPreview();}previewStatus.textContent=errorText(e);}}
      finally{previewActive=false;if(current())sync();else if(!panel.hidden&&tab==='Portrait')renderDetail();}
     });
     function showPreview(){previewImg.hidden=!previewState.blob;if(previewState.blob){const url=URL.createObjectURL(previewState.blob);previewImg.src=url;previewImg.decode().catch(()=>{}).finally(()=>URL.revokeObjectURL(url));}else previewImg.removeAttribute('src');updatePreview();}
     updatePreview=()=>{previewStatus.textContent=previewState.blob?(previewState.key===snapshot()?'Aperçu à jour':'Aperçu obsolète — ancienne image'):'Aucun aperçu demandé';};
     draftBox.append(h('h4','Aperçu du brouillon'),previewImg,previewStatus,previewButton);previewBox.append(savedBox,draftBox);
     const call=async(action,data)=>{
      const response=await api('/api/portrait-workshop/'+action,'POST',{race,gender,...data},false,'response',controller.signal);
      const result=await response.json();if(!response.ok)throw Error(result.error||'SERVICE_UNAVAILABLE');return result;
     };
     const explanations={NOT_HOMOLOGATED:'Catalogue candidat : génération et validation de production interdites.',CATALOGUE_UNAVAILABLE:'Catalogue indisponible pour cette identité.',INVALID_IDENTITY:'Race ou sexe non pris en charge.',INVALID_STRUCTURE:'Configuration JSON invalide.',IDENTITY_MISMATCH:'Configuration incompatible avec la race ou le sexe.',HISTORICAL_REFERENCE_UNAVAILABLE:'Référence historique indisponible ; configuration conservée.'};
     const errorText=e=>explanations[e.message]??'Opération refusée ou indisponible ; configuration conservée.';
     const generate=btn(draft.portrait_config?'Régénérer':'Générer',async()=>{
      if(pending||saving||!meta?.generationAllowed)return;
      const existing=draft.portrait_config!=null;
      if(jsonDrafts.has(draft)){message.textContent='Validez ou annulez le texte JSON avant de régénérer.';return;}
      if(existing&&!confirm('Générer une nouvelle configuration ? Les choix du brouillon seront remplacés uniquement si la génération réussit. Le portrait enregistré restera inchangé.'))return;
      await run('generate',{existing,replace:existing});
     });
     const validate=btn('Valider le JSON',async()=>{
      let config;try{config=JSON.parse(control.value);}catch{message.textContent='JSON invalide ; configuration conservée.';return;}
      await run('validate',{config});
     },true);
     const reset=btn('Annuler les modifications JSON',()=>{jsonDrafts.delete(draft);control.value=serialized();message.textContent='Texte JSON réinitialisé.';sync();},true);
     function sync(){
      previewButton.disabled=previewActive||pending||!meta?.generationAllowed||!draft.portrait_config||jsonDrafts.has(draft);generate.disabled=pending||previewActive||!meta?.generationAllowed;validate.disabled=pending;reset.disabled=pending;control.disabled=pending;
      generate.textContent=draft.portrait_config?'Régénérer':'Générer';
     }
     function renderChoices(){
      choices.replaceChildren();if(!meta?.catalogue?.slots)return;
      const cfg=draft.portrait_config;
      const compatible=cfg&&typeof cfg==='object'&&cfg.identity?.speciesId===race&&cfg.identity?.gender===gender&&cfg.provenance?.catalogueSha256===meta.provenance.catalogueSha256&&cfg.provenance?.resourceManifestSha256===meta.provenance.resourceManifestSha256;
      if(cfg&&!compatible)choices.append(h('p','Configuration historique ou identité incompatible : références conservées, aucune substitution.'));
      const editable=!!compatible&&meta.generationAllowed&&!pending&&!saving;
      if(!editable)choices.append(h('p','Personnalisation indisponible : configuration compatible et mode autorisé nécessaires.'));
      const ref=o=>({id:o.id,revision:o.revision});
      const same=(x,y)=>x?.id===y?.id&&x?.revision===y?.revision;
      const roles={skin:['skins',null],iris_color:['iris','eyes'],hair_color:['hair','hair'],brow_color:['hair','eyebrows'],beard_color:['hair',Object.hasOwn(meta.catalogue.slots,'facial-hair')?'facial-hair':'pilosity']};
      async function applyEdit(edit){
       if(!editable||pending||saving)return;
       if(jsonDrafts.has(draft)){message.textContent='Validez ou annulez le texte JSON avant de modifier les contrôles guidés.';return;}
       const next=structuredClone(cfg);edit(next);
       const removed=[];
       for(const [role,[family,slot]] of Object.entries(roles)){
        if(slot&&next.components[slot]==null&&Object.hasOwn(next.palettes,role)){delete next.palettes[role];removed.push(role);}
       }
       if(removed.length&&!confirm('Cette modification retire les palettes devenues inapplicables : '+removed.join(', ')+'. Continuer ?')){renderChoices();return;}
       await run('validate',{config:next});
      }
      function selector(key,options,selected,optional,onSelect){
       const section=h('section');section.append(h('h4',key+(optional?' — facultatif':' — obligatoire')));
       const match=options.find(o=>same(o,selected));
       if(selected&&!match)section.append(h('p','Référence historique non disponible : '+selected.id+' @ '+selected.revision));
       if(options.length===1&&!optional){section.append(h('p',(options[0].nativeId??options[0].id)+' @ '+options[0].revision));return section;}
       const list=h('select');list.setAttribute('aria-label',key);list.disabled=!editable||!!selected&&!match;
       const placeholder=new Option('—','');placeholder.disabled=true;list.append(placeholder);
       if(optional)list.append(new Option('Aucun','none'));
       for(const [i,o] of options.entries())list.append(new Option((o.nativeId??o.id)+' — '+(o.artisticStatus??meta.catalogue.status)+' @ '+o.revision,String(i)));
       list.value=match?String(options.indexOf(match)):selected?'':optional?'none':'';
       list.onchange=()=>{const value=list.value;list.value=match?String(options.indexOf(match)):selected?'':optional?'none':'';if(value==='none')onSelect(null);else if(options[Number(value)])onSelect(ref(options[Number(value)]));};
       if(options.length>12){const search=h('input');search.type='search';search.setAttribute('aria-label','Rechercher '+key);search.oninput=()=>{for(const opt of list.options)opt.hidden=opt.value!==''&&opt.value!=='none'&&!opt.selected&&!opt.textContent.toLowerCase().includes(search.value.toLowerCase());};section.append(search);}
       section.append(list);return section;
      }
      for(const [key,slot] of Object.entries(meta.catalogue.slots)){
       const mark=key==='scar'?'scars':key==='tattoo'?'tattoos':null;
       const selected=compatible?(mark?cfg.markings?.[mark]?.[0]:cfg.components?.[key]):null;
       choices.append(selector(key,slot.options,selected,mark?true:slot.optional,value=>applyEdit(next=>{if(mark)next.markings[mark]=value?[value]:[];else next.components[key]=value;})));
      }
      if(compatible)for(const [role,[family,slot]] of Object.entries(roles)){
       const options=meta.catalogue.palettes?.[family]??[];
       if(options.length&&(!slot||cfg.components?.[slot]!=null))choices.append(selector(role,options,cfg.palettes?.[role],false,value=>applyEdit(next=>{next.palettes[role]=value;})));
      }
     }
     async function run(action,data){
      if(pending||saving)return;pending=true;sync();renderChoices();message.textContent='Validation serveur en cours…';
      try{
       const saved=record?.portrait_config??null;
       const result=await call(action,action==='validate'?{...data,config:appearanceRevision(data.config,saved)}:data);
       if(!current())return;if(!result.ok||!result.config)throw Error('SERVICE_UNAVAILABLE');
       let config=result.config;
       if(action==='generate'){
        const revised=appearanceRevision(config,saved);
        if(revised.identity.appearanceRevision!==config.identity.appearanceRevision){const checked=await call('validate',{config:revised});if(!current())return;if(!checked.ok||!checked.config)throw Error('SERVICE_UNAVAILABLE');config=checked.config;}
       }
       change('portrait_config',config);jsonDrafts.delete(draft);control.value=serialized();refresh();renderChoices();message.textContent='Configuration validée dans le brouillon. Aucun joueur enregistré.';
      }catch(e){if(current())message.textContent=errorText(e);}finally{pending=false;if(current()){sync();renderChoices();}}
     }
     details.append(field('Configuration du portrait',control),validate,reset,message);
     atelier.append(note,generate,previewBox,choices,details);showPreview();sync();
     queueMicrotask(async()=>{
      if(!race||!gender){if(current())note.textContent='Renseignez la race et le sexe avant de générer.';return;}
      try{const result=await call('catalogue',{});if(!current())return;meta=result;
       note.textContent='Catalogue : '+race+' / '+gender+' — '+({candidate:meta.experimental?'Candidat — EXPÉRIMENTAL, sauvegarde non homologuée interdite':'Candidat — génération de production interdite',homologated:'Homologué',unavailable:'Indisponible'}[meta.catalogue.status]??'Indisponible');renderChoices();sync();
      }catch(e){if(current())note.textContent=errorText(e);}
     });
    }else if(editing&&portraitIntent==='custom'){
     const controller=new AbortController(),activeDraft=draft;
     const current=()=>!controller.signal.aborted&&atelier.isConnected&&draft===activeDraft&&portraitIntent==='custom';
     let dialog,observer;const urls=new Set();
     const dispose=()=>{controller.abort();observer?.disconnect();if(dialog){dialog.close();dialog.remove();}for(const url of urls)URL.revokeObjectURL(url);urls.clear();};
     portraitDisposers.add(dispose);
     // Serialize all operations, not only thumbnails: the server permits one at a time.
     let libraryQueue=Promise.resolve();
     const call=(action,data,valid=()=>true)=>{
      const run=libraryQueue.then(async()=>{
       if(!current()||!valid())throw Error('Demande obsolète');
       const response=await api('/api/portrait-library/'+action,'POST',data,false,'response',controller.signal);
       const result=await response.json();
       if(!response.ok)throw Object.assign(Error(result.error||'Bibliothèque indisponible'),{status:response.status});
       return result;
      });
      libraryQueue=run.catch(()=>{});return run;
     };
     const show=async(img,result)=>{const bytes=Uint8Array.from(atob(result.png),x=>x.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));urls.add(url);img.src=url;try{await img.decode();}finally{URL.revokeObjectURL(url);urls.delete(url);}};
     const selected=h('p'),status=h('p');status.setAttribute('role','status');
     const image=h('img');image.alt='Aperçu personnalisé du brouillon';image.width=256;image.height=256;image.hidden=true;
     function refreshSelected(){const value=customSelections.get(draft);selected.textContent=draft.portrait_path?(value?.path===draft.portrait_path?value.path+' — '+value.format+' '+value.width+' × '+value.height+' — '+value.bytes+' octets — vérifié':draft.portrait_path+' — non vérifié'):'Aucune ressource retenue';}
     const preview=btn('Prévisualiser le brouillon',async()=>{const value=customSelections.get(draft);if(!value||value.path!==draft.portrait_path){status.textContent='Vérifiez la ressource avant prévisualisation.';return;}preview.disabled=true;try{const result=await call('preview',{path:value.path,digest:value.digest});if(!current()||customSelections.get(draft)!==value)return;await show(image,result);if(current())image.hidden=false;status.textContent='Aperçu à jour';}catch(e){if(current()){image.hidden=true;image.removeAttribute('src');status.textContent=e.message;}}finally{if(current())preview.disabled=false;}});
     const open=btn('Sélectionner un portrait permanent',()=>{
      if(dialog||saving||sessionInvalid)return;
      dialog=h('dialog');dialog.setAttribute('aria-label','Sélectionner un portrait permanent');const d=dialog;
      const search=h('input');search.type='search';search.setAttribute('aria-label','Rechercher un portrait');
      const format=h('select');format.setAttribute('aria-label','Format graphique');for(const [v,l] of [['','Tous'],['png','PNG'],['jpeg','JPEG'],['webp','WebP']])format.append(new Option(l,v));
      const results=h('div'),note=h('p');note.setAttribute('role','status');
      let page=1,seq=0,chosen=null,verified=null,timer;
      const retain=btn('Retenir ce portrait',()=>{if(!verified||!current())return;customSelections.set(draft,verified);change('portrait_path',verified.path);image.hidden=true;image.removeAttribute('src');status.textContent='Référence retenue dans le brouillon, non enregistrée.';refreshSelected();refresh();d.close();});retain.disabled=true;
      const verify=btn('Vérifier la ressource',async()=>{const pick=chosen;if(!pick)return;verify.disabled=true;retain.disabled=true;try{const value=await call('verify',{path:pick.path},()=>dialog===d&&chosen===pick);if(dialog!==d||chosen!==pick)return;verified=value;note.textContent='Ressource vérifiée : '+value.path;retain.disabled=false;}catch(e){if(dialog===d)note.textContent=e.message;}finally{if(dialog===d)verify.disabled=false;}});verify.disabled=true;
      const next=btn('Page suivante',()=>{page++;load();}),prev=btn('Page précédente',()=>{page--;load();});
      async function load(){const id=++seq;chosen=verified=null;retain.disabled=verify.disabled=true;observer?.disconnect();results.replaceChildren();note.textContent='Chargement…';try{const data=await call('list',{q:search.value,format:format.value,page},()=>dialog===d&&id===seq);if(dialog!==d||id!==seq)return;note.textContent=data.rows.length?'Ressources compatibles proposées':'Aucun résultat sur cette page';next.disabled=!data.hasMore;prev.disabled=page===1;
       // Serialize visible thumbnail work to respect the single server operation budget.
       let chain=Promise.resolve();observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);const target=entry.target,value=target._portrait;chain=chain.then(async()=>{if(dialog!==d||id!==seq)return;try{const result=await call('thumbnail',{path:value.path,digest:value.digest},()=>dialog===d&&id===seq);if(dialog===d&&id===seq)await show(target,result);}catch{}});}});
       for(const row of data.rows){const box=h('section'),thumb=h('img');thumb.alt='Miniature '+row.path;thumb.width=128;thumb.height=128;thumb._portrait=row;box.append(thumb,h('p',row.path+' — '+row.format+' '+row.width+' × '+row.height+' — '+row.bytes+' octets'),btn('Choisir '+row.path,()=>{chosen=row;verified=null;retain.disabled=true;verify.disabled=false;note.textContent='Ressource proposée : vérification nécessaire.';}));results.append(box);observer.observe(thumb);}
      }catch(e){if(dialog===d&&id===seq)note.textContent=e.message;}}
      search.oninput=()=>{clearTimeout(timer);page=1;timer=setTimeout(load,300);};format.onchange=()=>{page=1;load();};
      d.append(h('h3','Bibliothèque permanente'),field('Recherche',search),field('Format',format),note,results,prev,next,verify,retain,btn('Annuler',()=>d.close(),true));
      d.addEventListener('close',()=>{clearTimeout(timer);observer?.disconnect();d.remove();dialog=null;if(current())open.focus();},{once:true});document.body.append(d);d.showModal();load();
     });
     atelier.append(selected,open,preview,image,status,h('p','Le fichier original ne sera ni modifié ni supprimé.'));refreshSelected();
    }else if(portraitIntent==='procedural'||portraitIntent==='custom'){const k=portraitIntent==='procedural'?'portrait_config':'portrait_path';atelier.append(h('p','Source présente — disponibilité du rendu distincte'),h('pre',tr(k,draft[k])));}
    refresh();atelier.append(diagnostic);
   }
   fields.append(atelier);
  }
  if(tab==='Carrière'){
   const section=h('section',undefined,'players-portrait-modes');
   section.append(h('h3','Expérience et réputation'));
   const summary=h('div',undefined,'players-career-summary');
   for(const [label,value] of [['Niveau',careerRank(draft.xp)],['Matchs joués',tr('matches_played',draft.matches_played)],['Réputation',reputationLabel(draft.reputation)+' · '+tr('reputation',draft.reputation)+'/100'],['Valeur sportive',Number.isFinite(draft.value)?new Intl.NumberFormat('fr-FR').format(draft.value):'—']]){
    const card=h('div',undefined,'players-stat');card.append(h('span',label),h('strong',value));summary.append(card);
   }
   section.append(summary);
   const xp=draft.xp,history=draft.progression;
   const known=Number.isSafeInteger(xp)&&xp>=0;
   const next=known?careerThresholds.find(t=>t>xp):undefined;
   section.append(h('h3','Progression sportive'));
   if(!editing&&Array.isArray(record?.careerWarnings)&&record.careerWarnings.length){const warning=h('div');warning.append(h('strong','Diagnostic de cohérence (informatif)'));for(const message of record.careerWarnings)warning.append(h('p',message));section.append(warning);}
   const progressBox=h('div',undefined,'players-career-progress');
   if(known&&next!==undefined){
    const index=careerThresholds.indexOf(next),base=careerThresholds[index-1]??0;
    const line=h('div',undefined,'players-career-progress-line');line.append(h('strong','Progression vers '+careerRanks[index+1]),h('span',xp+' / '+next+' SPP'));
    const bar=h('progress');bar.max=next-base;bar.value=xp-base;bar.setAttribute('aria-label','Progression vers '+careerRanks[index+1]);
    progressBox.append(line,bar,h('p',(next-xp)+' SPP restants','players-muted'));
   }else progressBox.append(h('strong',known?'Progression maximale atteinte — les SPP continuent de progresser.':'SPP non disponibles'));
   section.append(progressBox);
   if(!Array.isArray(history?.applied)||!Array.isArray(history?.pending)){
    section.append(h('p','Historique de progression non disponible.'));
   }else{
    const table=h('table'),head=h('thead'),header=h('tr'),body=h('tbody');
    for(const label of ['Palier','SPP','Jet 2D6','Amélioration','État'])header.append(h('th',label));
    head.append(header);table.append(head);
    for(const [i,threshold] of careerThresholds.entries()){
     const level=i+1,a=history.applied.find(e=>e.level===level),p=history.pending.find(e=>e.level===level),entry=a??p;
     const choice=a?.choice;
     const improvement=choice?.type==='skill'?tr('skills',choice.id):choice?.type==='stat'?'+'+1+' '+String(choice.id).toUpperCase():choice?.type==='none'?'Aucune amélioration':'—';
     const state=a?(choice?.type==='none'?'Consommé sans amélioration':'Acquis'):p?'En attente':known&&xp>=threshold?'À traiter':known?(threshold===next?'Prochain':'Verrouillé'):'Inconnu';
     const row=h('tr');
     row.className='players-career-row '+(a?'career-acquired':p?'career-pending':threshold===next?'career-next':'career-locked');
     row.append(h('td',careerRanks[level]),h('td',String(threshold)));
     const dice=h('td');if(Array.isArray(entry?.roll)&&entry.roll.length===2&&entry.roll.every(n=>Number.isInteger(n)&&n>=1&&n<=6)){const roll=h('span',undefined,'players-career-dice');roll.setAttribute('aria-label',entry.roll.join(' + ')+' = '+entry.roll.reduce((s,n)=>s+n,0));for(const n of entry.roll){const die=h('span','⚀⚁⚂⚃⚄⚅'[n-1]);die.setAttribute('aria-hidden','true');roll.append(die);}roll.append(h('small',' = '+entry.roll.reduce((s,n)=>s+n,0)));dice.append(roll);}else dice.textContent='—';
     row.append(dice,h('td',improvement),h('td',state));
     body.append(row);
    }
    table.append(body);const wrap=h('div',undefined,'table-wrap');wrap.append(table);section.append(wrap);
   }
   fields.append(section);
  }
  for(const k of tab==='Portrait'?[]:groups[tab]){
   let control;const v=draft[k];if(!editing||locked.includes(k))control=h('span',tr(k,v));
   else if(k==='skills'){control=h('select');control.multiple=true;for(const [id,l] of options(k)){const o=new Option(l,id);o.selected=(v??[]).includes(id);control.append(o);}control.onchange=()=>change(k,[...control.selectedOptions].map(x=>x.value));}
   else if(relation[k]||['status','player_type'].includes(k)){
    let opts=options(k);if(k==='position_id'&&draft.race_id){const known=catalog.profiles.filter(p=>p.race===draft.race_id).map(p=>p.position);opts=opts.filter(([id])=>known.includes(id)||id===v);}if(k==='profile_id')opts=opts.filter(([id])=>catalog.profiles.some(p=>p.id===id&&p.race===draft.race_id&&p.position===draft.position_id));
    control=select(k,opts,v,x=>{change(k,x||null);if(['race_id','position_id'].includes(k)){draft.profile_id=null;if(k==='race_id'&&!catalog.profiles.some(p=>p.race===x&&p.position===draft.position_id))draft.position_id=null;renderDetail();}else if(k==='profile_id'&&x&&confirm('Préremplir les caractéristiques, la valeur et les compétences depuis ce profil ?')){const p=catalog.profiles.find(y=>y.id===x);for(const n of ['ma','st','ag','av','skills'])draft[n]=p[n];draft.value=p.cost;renderDetail();}},'Sélectionner');
   }else if(k==='portrait_config'){control=h('textarea');control.value=typeof v==='string'?v:v?JSON.stringify(v,null,2):'';control.oninput=()=>change(k,control.value);}
   else{control=input(k,v,x=>change(k,x===''?null:numeric.includes(k)?Number(x):x),numeric.includes(k)?'number':'text');if(numeric.includes(k)){control.step='1';if(positive.includes(k))control.min='1';else if(k!=='morale')control.min='0';}}
   const wrapper=field(labels[k]+(required.includes(k)?' *':''),control);
   if(editing&&relation[k]&&control.tagName==='SELECT'){const find=h('input');find.type='search';find.placeholder='Rechercher dans les choix';find.setAttribute('aria-label','Rechercher '+labels[k]);find.oninput=()=>{const q=find.value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');for(const opt of control.options)opt.hidden=!opt.selected&&!opt.textContent.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q);};wrapper.insertBefore(find,control);}
   if(editing&&control.tagName==='INPUT'&&required.includes(k))control.required=true;
   fields.append(wrapper);
  }
  const meta=h('details');meta.open=technical;meta.ontoggle=()=>technical=meta.open;meta.append(h('summary','Métadonnées techniques'),...['id','created_at','updated_at'].map(k=>h('p',labels[k]+' : '+tr(k,draft[k]))));
  const actions=h('div',undefined,'toolbar players-detail-actions');actions.append(btn(editing?'Annuler':'Retour aux joueurs',()=>{if(saving||uncertainSave||dirty&&!confirm('Abandonner les modifications ?'))return;dirty=false;msg.textContent='';mode=mode==='edit'?'detail':'list';if(mode==='detail'){draft={...record};portraitIntent=storedMode(record);renderDetail();}else renderList();},true));
  if(editing){const save=btn(mode==='new'?'Créer le joueur':'Enregistrer',async()=>{if(saving||modeDialog||uncertainSave||sessionInvalid)return;if(portraitIntent==='procedural'&&jsonDrafts.has(draft)){tab='Portrait';msg.textContent='Validez ou annulez le texte JSON avant enregistrement.';renderDetail();return;}if(incomplete(draft,portraitIntent)){tab='Portrait';msg.textContent='Mode de portrait incomplet : source requise.';renderDetail();return;}const missing=required.find(k=>!validRequired(k));if(missing){tab=Object.keys(groups).find(t=>groups[t].includes(missing));msg.textContent=labels[missing]+' : valeur obligatoire ou invalide';renderDetail();return;}const payload={};for(const k of Object.values(groups).flat())if(!locked.includes(k)&&Object.hasOwn(draft,k)&&(mode==='new'||JSON.stringify(draft[k])!==JSON.stringify(record[k])))payload[k]=draft[k];try{if(typeof payload.portrait_config==='string')payload.portrait_config=payload.portrait_config.trim()?JSON.parse(payload.portrait_config):null;if(portraitIntent==='procedural'&&(mode==='new'||Object.hasOwn(payload,'portrait_config')||Object.hasOwn(payload,'race_id')||Object.hasOwn(payload,'gender'))){if(draft.portrait_config?.generation?.mode==='qualification'){msg.textContent='Configuration expérimentale : sauvegarde interdite.';return;}if(previews.get(draft)?.key!==JSON.stringify([draft.race_id,draft.gender,portraitIntent,draft.portrait_config])&&!confirm('Apparence non vérifiée visuellement. Enregistrer quand même ?'))return;}if(portraitIntent==='custom'&&(mode==='new'||Object.hasOwn(payload,'portrait_path')||Object.hasOwn(payload,'race_id')||Object.hasOwn(payload,'gender'))){const value=customSelections.get(draft);if(!value||value.path!==draft.portrait_path){msg.textContent='Vérifiez le portrait permanent avant enregistrement.';return;}payload.portraitDigest=value.digest;}if(mode==='edit'&&!Object.keys(payload).length){msg.textContent='Aucune modification.';return;}if(payload.status==='dead'&&record?.status!=='dead'&&!confirm('Confirmer le passage au statut décédé ?'))return;saving=true;save.disabled=true;
 const submittedId=mode==='edit'?record.id:null;
 const submittedRevision=record?.revision;
 const controls=[...panel.querySelectorAll('button,input,select,textarea')].map(e=>[e,e.disabled]);
 clearPortraits();for(const [e] of controls)e.disabled=true;
 msg.textContent='Enregistrement en cours…';
 try{
  const response=await api('/api/players'+(submittedId?'/'+submittedId:''),submittedId?'PUT':'POST',submittedId?{...payload,revision:submittedRevision}:payload,false,'response');
  const result=await response.json();
  if(sessionInvalid)return;
  if(!response.ok){
   if(response.status>=500)throw Error('Résultat non confirmé');
   msg.textContent=result.error||'Enregistrement refusé';
   if(response.status===409&&submittedId&&String(result.error).startsWith('Conflit concurrent')){
    const conflict=h('dialog');conflict.setAttribute('aria-label','Cette fiche a été modifiée');
    const remote=h('pre','Version distante non chargée'),local=h('pre',JSON.stringify(draft,null,2));
    conflict.append(h('h3','Cette fiche a été modifiée'),h('h4','Votre brouillon'),local,h('h4','Version distante'),remote,
      btn('Consulter la version enregistrée',async()=>{try{const value=await api('/api/players/'+submittedId);remote.textContent=JSON.stringify(value,null,2);}catch{remote.textContent='Consultation indisponible';}}),
      btn('Conserver mon brouillon',()=>conflict.close(),true),
      btn('Abandonner mon brouillon et recharger',async()=>{if(!confirm('Abandonner votre brouillon ?'))return;try{const value=await api('/api/players/'+submittedId);record=value;draft={...value};portraitIntent=storedMode(value);dirty=false;mode='detail';conflict.close();msg.textContent='Version enregistrée rechargée.';renderDetail();}catch{remote.textContent='Rechargement indisponible';}}));
    conflict.addEventListener('close',()=>conflict.remove(),{once:true});document.body.append(conflict);conflict.showModal();
   }
   return;
  }
  if(!result?.id||typeof result.revision!=='string'||(submittedId&&result.id!==submittedId))throw Error('Réponse non confirmée');
  record=result;draft={...record};portraitIntent=storedMode(record);dirty=false;mode='detail';msg.textContent='Joueur enregistré.';renderDetail();
 }catch{
  uncertainSave=true;msg.textContent='Résultat d’enregistrement indéterminé. Ne pas réessayer sans vérifier l’état enregistré.';
  const reconcile=btn('Consulter l’état enregistré',async()=>{
   if(!submittedId){msg.textContent='Création non confirmée : aucune nouvelle création automatique. Vérification manuelle requise.';return;}
   try{const value=await api('/api/players/'+submittedId);const d=h('dialog');d.setAttribute('aria-label','Résultat à vérifier');d.append(h('p','La lecture ne prouve pas à elle seule que la demande a été appliquée.'),h('pre',JSON.stringify(value,null,2)),btn('Conserver mon brouillon',()=>d.close(),true),btn('Abandonner mon brouillon et recharger',()=>{if(!confirm('Abandonner le brouillon et recharger la version enregistrée ?'))return;record=value;draft={...value};portraitIntent=storedMode(value);uncertainSave=false;dirty=false;mode='detail';d.close();renderDetail();}));d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();}catch{msg.textContent='État enregistré indisponible. Nouvelle écriture interdite.';}
  });actions.append(reconcile);
 }finally{saving=false;for(const [e,disabled] of controls)if(e.isConnected)e.disabled=disabled;save.disabled=uncertainSave;}
 }catch(e){msg.textContent=e.message;}finally{saving=false;save.disabled=uncertainSave;}});actions.append(save);}else actions.append(btn('Modifier',()=>{mode='edit';draft={...record};portraitIntent=storedMode(record);msg.textContent='';renderDetail();}));
  refreshProgress();panel.append(top,tabs,fields,meta,...(editing?[progress]:[]),msg,actions);
 }
 return {open,leave,languageChanged(){if(!panel.hidden&&catalog){if(mode==='list')renderList();else renderDetail();}}};
}
