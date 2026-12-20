import {element as el} from '/static/roughby-module-ui.mjs';
const val=v=>v==null?'—':String(v);
const name=p=>[p.first_name,p.last_name].filter(Boolean).join(' ');
const money=v=>v==null?'—':Number(v).toLocaleString('fr-FR')+' PO';
function icon(n){const i=el('img');i.src='/static/roughby-icon-'+n+'.svg';i.alt='';return i;}
function portrait(p,cls){const i=el('img',undefined,cls);i.src='/api/club-portrait/'+encodeURIComponent(p.id)+'?size='+(cls==='rb-face'?128:256);i.alt='Portrait de '+name(p);i.loading='lazy';return i;}
function gauge(v,fatigue=false){const w=el('div',undefined,'rb-gauge');w.append(el('span',val(v)));if(v!=null){const m=el('meter');m.min=0;m.max=100;m.value=Math.max(0,Math.min(100,Number(v)));m.className=fatigue?'fatigue':'';m.setAttribute('aria-label',fatigue?'Fatigue':'Popularité');w.append(m);}return w;}
function morale(v){const w=el('span',undefined,'rb-morale');if(v!=null)w.append(icon(v>=70?'morale-happy':v>=40?'morale-neutral':'morale-unhappy'));w.append(el('span',val(v)));return w;}
export function mount({root,signal,request,navigate}){
 const page=el('section',undefined,'rb-roster');root.replaceChildren(page);
 const top=el('div',undefined,'rb-roster-top'),title=el('h1','Équipe / Effectif'),tabs=el('nav',undefined,'rb-roster-tabs');top.append(title,tabs);page.append(top);
 for(const [label,img] of [['Effectif','team'],['Composition','formation'],['Entraînement','training'],['Recrutement','recruitment'],['Contrats','contracts']]){const b=el('button');b.type='button';b.append(icon(img),el('span',label));b.disabled=!['Effectif','Composition','Entraînement'].includes(label);if(label==='Effectif'){b.setAttribute('aria-current','page');b.addEventListener('click',()=>{training=false;activityPanel.hidden=true;layout.classList.remove('rb-training-layout');title.textContent='Équipe / Effectif';for(const t of tabs.querySelectorAll('button'))t.removeAttribute('aria-current');b.setAttribute('aria-current','page');renderDetail();},{signal});}else if(label==='Entraînement')b.addEventListener('click',()=>showTraining(),{signal});else if(label==='Composition')b.addEventListener('click',()=>navigate('/game/composition'),{signal});else b.title='Fonctionnalité indisponible';tabs.append(b);}
 const layout=el('div',undefined,'rb-roster-layout'),left=el('section',undefined,'rb-roster-list'),detail=el('aside',undefined,'rb-player-detail');const activityPanel=el('aside',undefined,'rb-player-detail rb-training-activities');activityPanel.hidden=true;layout.append(left,detail,activityPanel);page.append(layout);
 const filters=el('div',undefined,'rb-roster-filters'),count=el('span','Chargement…'),position=el('select'),status=el('select'),search=el('input');search.type='search';search.placeholder='Rechercher un joueur…';search.setAttribute('aria-label','Rechercher un joueur');position.setAttribute('aria-label','Poste');status.setAttribute('aria-label','Statut');
 const option=(s,v,t)=>{const o=el('option',t);o.value=v;s.append(o);};option(position,'','Tous les postes');option(status,'','Tous les statuts');filters.append(count,position,status,search);left.append(filters);
 const scroll=el('div',undefined,'rb-roster-scroll'),table=el('table',undefined,'rb-roster-table'),head=el('thead'),hr=el('tr'),body=el('tbody');head.append(hr);table.append(head,body);scroll.append(table);left.append(scroll);
 const cols=[['N°','shirt_number'],['Portrait',null],['Nom, prénom','name'],['Poste','position_id'],['Âge','age'],['Popularité','reputation'],['Fatigue','fatigue'],['Moral','morale'],['Salaire','salary']];
 let players=[],selected=null,sort=null,dir=1,tab=0,loaded=false,training=false;
 const dictionaries={};
 const label=(kind,id)=>dictionaries[kind]?.[kind==='skills'?String(id).toLowerCase().replace(/[\s_-]+/g,''):id]?.name??val(id);
 async function loadLabels(){await Promise.all(['positions','races','skills'].map(async kind=>{try{const response=await fetch('/static/roughby-fr-'+kind+'.json',{signal});if(response.ok)dictionaries[kind]=await response.json();}catch{ /* A missing dictionary must not prevent roster loading. */ }}));}
 for(const [label,key] of cols){const th=el('th');th.scope='col';if(key){const b=el('button',label);b.type='button';b.addEventListener('click',()=>{dir=sort===key?-dir:1;sort=key;render();},{signal});th.append(b);}else th.textContent=label;hr.append(th);}
 function renderDetail(){detail.replaceChildren();if(!selected){activityPanel.replaceChildren();detail.append(el('p',loaded?'Aucun joueur sélectionné':'Chargement de la fiche…'));return;}const p=selected;
 const hero=el('div',undefined,'rb-player-hero'),identity=el('div');hero.append(portrait(p,'rb-player-portrait'),identity);identity.append(el('h2',name(p)),el('p',label('races',p.race_id)),el('strong',label('positions',p.position_id),'rb-position'),el('p','Âge : '+val(p.age)+' ans'),el('p','N° '+val(p.shirt_number)));detail.append(hero);
 const metrics=el('div',undefined,'rb-player-metrics');for(const [label,node] of [['Popularité',gauge(p.reputation)],['Fatigue',gauge(p.fatigue,true)],['Moral',morale(p.morale)]]){const box=el('div');box.append(el('small',label),node);metrics.append(box);}detail.append(metrics);
 const sub=el('div',undefined,'rb-player-tabs');['Caractéristiques','Compétences','Contrat','Historique'].forEach((label,i)=>{const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(tab===i));b.addEventListener('click',()=>{tab=i;renderDetail();},{signal});sub.append(b);});detail.append(sub);
 const panel=el('div',undefined,'rb-player-panel');if(tab===0){const stats=el('div',undefined,'rb-player-stats');for(const [label,k] of [['MOU','ma'],['FOR','st'],['AGI','ag'],['ARM','av']]){const box=el('div');box.append(el('small',label),el('strong',val(p[k])));stats.append(box);}panel.append(stats,el('h3','Profil'),el('p',p.profile_id??'Profil indisponible'));}else if(tab===1){panel.append(el('h3','Compétences'),el('p',Array.isArray(p.skills)?p.skills.map(id=>label('skills',id)).join(' · ')||'Aucune compétence':'Indisponible'));}else if(tab===2){panel.append(el('h3','Contrat'),el('p','Salaire : '+money(p.salary)),el('p','Durée indisponible'));}else{for(const [label,k] of [['Matchs','matches_played'],['Touchdowns','touchdowns'],['Passes','completions'],['Interceptions','interceptions'],['Sorties','casualties'],['MVP','mvp_awards'],['Expérience','xp']])panel.append(el('p',label+' : '+val(p[k])));}detail.append(panel);
 const actions=el('div',undefined,'rb-player-actions');for(const [label,img] of [['Entraîner','training'],['Détails','search'],['Actions',null]]){const b=el('button');b.type='button';if(img)b.append(icon(img));b.append(el('span',label));if(label==='Entraîner')b.addEventListener('click',()=>showTraining(),{signal});else if(label==='Détails')b.addEventListener('click',()=>{tab=0;renderDetail();},{signal});else{b.disabled=true;b.title='Fonctionnalité indisponible';}actions.append(b);}detail.append(actions);if(training)void renderTraining(p);
 }
 async function showTraining(){
  training=true;activityPanel.hidden=false;layout.classList.add('rb-training-layout');title.textContent='Équipe / Entraînement';
  for(const b of tabs.querySelectorAll('button')){b.removeAttribute('aria-current');if(b.textContent==='Entraînement')b.setAttribute('aria-current','page');}
  renderDetail();
 }
 async function renderTraining(p){
  const panel=el('section',undefined,'rb-player-panel');
  panel.append(el('h3','Activités d’entraînement'),el('p','Les entraînements réels sont actuellement verrouillés.'));
  activityPanel.replaceChildren(panel);
  try{
   const response=await request('/api/club/training');if(!response.ok)throw Error();
   const data=await response.json();if(signal?.aborted||!panel.isConnected)return;
   for(const a of data.activities??[]){
    const card=el('div',undefined,'rb-player-panel'),image=el('img');
    image.src='/static/training-'+a.id+'.webp';image.alt='';image.width=120;
    const label={strength:'Force',agility:'Agilité',movement:'Mouvement'}[a.id];
    card.append(image,el('h3',label));
    if(a.valid){card.append(el('p','Coût : '+money(a.treasuryCost)+' · Fatigue : +'+a.fatigueCost),el('p','Bonus potentiel : +'+a.bonus),el('p','Réussite : '+(a.probabilities.success*100).toFixed(0)+' %'));}
    else card.append(el('p','Configuration indisponible'));
    const b=el('button','Entraîner');b.disabled=true;card.append(b);panel.append(card);
   }
  }catch{if(panel.isConnected)panel.append(el('p','Configuration des entraînements indisponible.'));}
 }
 function render(){let list=players.filter(p=>(!position.value||p.position_id===position.value)&&(!status.value||p.status===status.value)&&name(p).toLocaleLowerCase('fr').includes(search.value.toLocaleLowerCase('fr')));if(sort)list.sort((a,b)=>{const x=sort==='name'?name(a):sort==='position_id'?label('positions',a.position_id):a[sort],y=sort==='name'?name(b):sort==='position_id'?label('positions',b.position_id):b[sort];return x==null?y==null?0:1:y==null?-1:dir*(typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'fr'));});if(!list.some(p=>p.id===selected?.id)){selected=list[0]??null;tab=0;}count.textContent=loaded?'Tous ('+list.length+'/'+players.length+')':'Chargement…';body.replaceChildren();for(const p of list){const tr=el('tr');tr.className=p.id===selected?.id?'selected':'';const n=el('button',name(p));n.type='button';n.setAttribute('aria-pressed',String(p.id===selected?.id));const choose=()=>{selected=p;tab=0;for(const row of body.rows){const active=row.dataset.player===p.id;row.classList.toggle('selected',active);row.querySelector('button').setAttribute('aria-pressed',String(active));}renderDetail();};tr.dataset.player=p.id;tr.addEventListener('click',choose,{signal});const nodes=[val(p.shirt_number),portrait(p,'rb-face'),n,label('positions',p.position_id),val(p.age),gauge(p.reputation),gauge(p.fatigue,true),morale(p.morale),money(p.salary)];for(const node of nodes){const td=el('td');if(typeof node==='string')td.textContent=node;else td.append(node);tr.append(td);}body.append(tr);}renderDetail();}
 for(const control of [position,status,search])control.addEventListener(control===search?'input':'change',render,{signal});render();
 if(request)void(async()=>{try{const sr=await request('/api/session');if(!sr.ok)throw Error();const session=await sr.json();const cr=await request('/api/clubs/'+encodeURIComponent(session.clubId));if(!cr.ok)throw Error();const club=await cr.json();if(signal?.aborted)return;if(!Array.isArray(club.players))throw Error();await loadLabels();if(signal?.aborted)return;players=club.players;loaded=true;for(const v of new Set(players.map(p=>p.position_id).filter(Boolean)))option(position,v,label('positions',v));for(const v of new Set(players.map(p=>p.status).filter(Boolean)))option(status,v,v);render();}catch{if(!signal?.aborted){count.textContent='Effectif indisponible';detail.replaceChildren(el('p','Impossible de charger les joueurs.'));}}})();
}
export function unmount(){}
