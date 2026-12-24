import {createTrainingRequest} from '/static/roughby-training-request.mjs';
import {renderTrainingResult} from '/static/roughby-training-result.mjs';
import {element as el} from '/static/roughby-module-ui.mjs';
const val=v=>v==null?'—':String(v);
const name=p=>[p.first_name,p.last_name].filter(Boolean).join(' ');
const money=v=>v==null?'—':Number(v).toLocaleString('fr-FR')+' PO';
function icon(n){const i=el('img');i.src='/static/roughby-icon-'+n+'.svg';i.alt='';return i;}
function portrait(p,cls){const i=el('img',undefined,cls);i.src='/api/club-portrait/'+encodeURIComponent(p.id)+'?size='+(cls==='rb-face'?128:256);i.alt='Portrait de '+name(p);i.loading='lazy';return i;}
function gauge(v,fatigue=false){const w=el('div',undefined,'rb-gauge');w.append(el('span',val(v)));if(v!=null){const m=el('meter');m.min=0;m.max=100;m.value=Math.max(0,Math.min(100,Number(v)));m.className=fatigue?'fatigue':'';m.setAttribute('aria-label',fatigue?'Fatigue':'Popularité');w.append(m);}return w;}
function morale(v){const w=el('span',undefined,'rb-morale');if(v!=null)w.append(icon(v>=70?'morale-happy':v>=40?'morale-neutral':'morale-unhappy'));w.append(el('span',val(v)));return w;}
export function mount({root,signal,request,navigate,teamTab}){
 const page=el('section',undefined,'rb-roster');root.replaceChildren(page);
 const top=el('div',undefined,'rb-roster-top'),title=el('h1','Équipe / Effectif'),tabs=el('nav',undefined,'rb-roster-tabs');top.append(title,tabs);page.append(top);
 const english=document.documentElement.lang.toLowerCase().startsWith('en');
 const translations={"Équipe / Entraînement":"Team / Training","Entraînement":"Training","Entraîner":"Train","Confirmation de l’entraînement":"Training confirmation","Fermer":"Close","Trésorerie : ":"Treasury: ","Fatigue : ":"Fatigue: ","Réussite":"Success","Sans progression":"No improvement","Blessure":"Injury","Indisponibilité possible : ":"Possible unavailability: ","Les coûts s’appliquent à toute tentative résolue. Aucun coût avant confirmation.":"Costs apply to every settled attempt. No cost before confirmation.","Exécution actuellement verrouillée par le serveur.":"Execution is currently locked by the server.","Confirmer":"Confirm","Résolution en cours…":"Resolving…","Commande non résolue. Réessayer uniquement cette même commande.":"Unresolved command. Retry only this same command.","Commande refusée":"Command refused","Récupérer la commande":"Recover command","Activités d’entraînement":"Training activities","Les entraînements réels sont actuellement verrouillés.":"Live training is currently locked.","Force":"Strength","Agilité":"Agility","Mouvement":"Movement","Bonus actif":"Active bonus","Joueur indisponible":"Player unavailable","Fatigue maximale dépassée":"Maximum fatigue exceeded","Trésorerie insuffisante":"Insufficient treasury","Caractéristique : ":"Attribute: ","Exécution verrouillée par le serveur":"Execution locked by server","Coût : ":"Cost: "," · Fatigue : +":" · Fatigue: +","Bonus potentiel : +":"Potential bonus: +","Réussite : ":"Success: ","Configuration indisponible":"Configuration unavailable","Voir les conditions":"View conditions","Configuration des entraînements indisponible.":"Training configuration unavailable.","Indisponibilité médicale":"Medical unavailability","Disponible médicalement":"Medically available","Bonus d’entraînement actif — jusqu’au prochain match admissible":"Active training bonus — until next eligible match","Blessure : ":"Injury: ","Impossible de vérifier l’éligibilité.":"Unable to verify eligibility.","Actualisation impossible. Rechargez la page.":"Refresh failed. Reload the page."};
 const tr=value=>english?(translations[value]??value):value;
 for(const [label,img] of [['Effectif','team'],['Composition','formation'],[tr('Entraînement'),'training'],['Recrutement','recruitment'],['Contrats','contracts']]){const b=el('button');b.type='button';b.append(icon(img),el('span',label));b.disabled=!['Effectif','Composition',tr('Entraînement'),'Recrutement'].includes(label);if(label==='Effectif'){b.setAttribute('aria-current','page');b.addEventListener('click',()=>{training=false;activityPanel.replaceChildren();activityPanel.hidden=true;layout.classList.remove('rb-training-layout');title.textContent='Équipe / Effectif';for(const t of tabs.querySelectorAll('button'))t.removeAttribute('aria-current');b.setAttribute('aria-current','page');renderDetail();},{signal});}else if(label===tr('Entraînement'))b.addEventListener('click',()=>showTraining(),{signal});else if(label==='Composition')b.addEventListener('click',()=>navigate('/game/composition'),{signal});else if(label==='Recrutement')b.addEventListener('click',()=>navigate('/game/recruitment'),{signal});else b.title='Fonctionnalité indisponible';tabs.append(b);}
 const layout=el('div',undefined,'rb-roster-layout'),left=el('section',undefined,'rb-roster-list'),detail=el('aside',undefined,'rb-player-detail');const activityPanel=el('aside',undefined,'rb-player-detail rb-training-activities');activityPanel.hidden=true;layout.append(left,detail,activityPanel);page.append(layout);
 const filters=el('div',undefined,'rb-roster-filters'),count=el('span','Chargement…'),position=el('select'),status=el('select'),search=el('input');search.type='search';search.placeholder='Rechercher un joueur…';search.setAttribute('aria-label','Rechercher un joueur');position.setAttribute('aria-label','Poste');status.setAttribute('aria-label','Statut');
 const option=(s,v,t)=>{const o=el('option',t);o.value=v;s.append(o);};option(position,'','Tous les postes');option(status,'','Tous les statuts');filters.append(count,position,status,search);left.append(filters);
 const scroll=el('div',undefined,'rb-roster-scroll'),table=el('table',undefined,'rb-roster-table'),head=el('thead'),hr=el('tr'),body=el('tbody');head.append(hr);table.append(head,body);scroll.append(table);left.append(scroll);
 const cols=[['N°','shirt_number'],['Portrait',null],['Nom, prénom','name'],['Poste','position_id'],['Âge','age'],['Popularité','reputation'],['Fatigue','fatigue'],['Moral','morale'],['Salaire','salary']];
 let players=[],selected=null,sort=null,dir=1,tab=0,loaded=false,training=false,trainingRequest=null;
 const dictionaries={};
 const label=(kind,id)=>dictionaries[kind]?.[kind==='skills'?String(id).toLowerCase().replace(/[\s_-]+/g,''):id]?.name??val(id);
 async function loadLabels(){await Promise.all(['positions','races','skills','injuries'].map(async kind=>{try{const response=await fetch('/static/roughby-'+(english&&kind==='injuries'?'en':'fr')+'-'+kind+'.json',{signal});if(response.ok)dictionaries[kind]=await response.json();}catch{ /* A missing dictionary must not prevent roster loading. */ }}));}
 for(const [label,key] of cols){const th=el('th');th.scope='col';if(key){const b=el('button',label);b.type='button';b.addEventListener('click',()=>{dir=sort===key?-dir:1;sort=key;render();},{signal});th.append(b);}else th.textContent=label;hr.append(th);}
 function renderDetail(){detail.replaceChildren();if(!selected){activityPanel.replaceChildren();detail.append(el('p',loaded?'Aucun joueur sélectionné':'Chargement de la fiche…'));return;}const p=selected;
 const hero=el('div',undefined,'rb-player-hero'),identity=el('div');hero.append(portrait(p,'rb-player-portrait'),identity);identity.append(el('h2',name(p)),el('p',label('races',p.race_id)),el('strong',label('positions',p.position_id),'rb-position'),el('p','Âge : '+val(p.age)+' ans'),el('p','N° '+val(p.shirt_number)));detail.append(hero);
 const metrics=el('div',undefined,'rb-player-metrics');for(const [label,node] of [['Popularité',gauge(p.reputation)],['Fatigue',gauge(p.fatigue,true)],['Moral',morale(p.morale)]]){const box=el('div');box.append(el('small',label),node);metrics.append(box);}detail.append(metrics);if(training){detail.append(el('p',p.medically_unavailable?tr('Indisponibilité médicale'):p.status==='active'?tr('Disponible médicalement'):tr('Joueur indisponible')));if(p.has_active_training_bonus)detail.append(el('strong',tr('Bonus d’entraînement actif — jusqu’au prochain match admissible')));for(const injury of p.temporary_injuries??[])detail.append(el('p',tr('Blessure : ')+label('injuries',injury.code)+' · '+new Date(injury.expires_at).toLocaleString(english?'en-GB':'fr-FR')));}
 const sub=el('div',undefined,'rb-player-tabs');['Caractéristiques','Compétences','Contrat','Historique'].forEach((label,i)=>{const b=el('button',label);b.type='button';b.setAttribute('aria-pressed',String(tab===i));b.addEventListener('click',()=>{tab=i;renderDetail();},{signal});sub.append(b);});detail.append(sub);
 const panel=el('div',undefined,'rb-player-panel');if(tab===0){const stats=el('div',undefined,'rb-player-stats');for(const [label,k] of [['MOU','ma'],['FOR','st'],['AGI','ag'],['ARM','av']]){const box=el('div');box.append(el('small',label),el('strong',training?val(p[k])+' → '+val(p.effective?.[k]):val(p[k])));stats.append(box);}panel.append(stats,el('h3','Profil'),el('p',p.profile_id??'Profil indisponible'));}else if(tab===1){panel.append(el('h3','Compétences'),el('p',Array.isArray(p.skills)?p.skills.map(id=>label('skills',id)).join(' · ')||'Aucune compétence':'Indisponible'));}else if(tab===2){panel.append(el('h3','Contrat'),el('p','Salaire : '+money(p.salary)),el('p','Durée indisponible'));}else{for(const [label,k] of [['Matchs','matches_played'],['Touchdowns','touchdowns'],['Passes','completions'],['Interceptions','interceptions'],['Sorties','casualties'],['MVP','mvp_awards'],['Expérience','xp']])panel.append(el('p',label+' : '+val(p[k])));}detail.append(panel);
 const actions=el('div',undefined,'rb-player-actions');for(const [label,img] of [[tr('Entraîner'),'training'],['Détails','search'],['Actions',null]]){const b=el('button');b.type='button';if(img)b.append(icon(img));b.append(el('span',label));if(label===tr('Entraîner'))b.addEventListener('click',()=>showTraining(),{signal});else if(label==='Détails')b.addEventListener('click',()=>{tab=0;renderDetail();},{signal});else{b.disabled=true;b.title='Fonctionnalité indisponible';}actions.append(b);}detail.append(actions);if(training)void renderTraining(p);
 }
 async function refreshTrainingRoster(){
  try{const sr=await request('/api/session');if(!sr.ok)throw Error();const session=await sr.json();const cr=await request('/api/clubs/'+encodeURIComponent(session.clubId));if(!cr.ok)throw Error();const club=await cr.json();if(signal?.aborted)return;if(!Array.isArray(club.players))throw Error();const headerTreasury=document.querySelector('.game-header .global-status > span:last-child');if(headerTreasury&&club.treasury!=null&&Number.isFinite(Number(club.treasury)))headerTreasury.textContent=money(club.treasury);const id=selected?.id;players=club.players;selected=players.find(p=>p.id===id)??null;render();return true;}catch{if(!signal?.aborted)activityPanel.append(el('p',tr('Actualisation impossible. Rechargez la page.')));return false;}
 }
 async function showTraining(){
  training=true;tab=0;activityPanel.hidden=false;layout.classList.add('rb-training-layout');title.textContent=tr('Équipe / Entraînement');
  for(const b of tabs.querySelectorAll('button')){b.removeAttribute('aria-current');if(b.textContent===tr('Entraînement'))b.setAttribute('aria-current','page');}
  renderDetail();
 }
 function trainingEligible(p,a,data){
  return data.enabled===true&&a.valid===true&&p.status==='active'&&!p.medically_unavailable&&!p.has_active_training_bonus&&Number(p.fatigue)+a.fatigueCost<=100&&Number(data.treasury)>=a.treasuryCost;
 }
 function trainingConfirmation(p,a,data){
  const dialog=el('dialog',undefined,'rb-training-dialog');
  const heading=el('h2',tr('Confirmation de l’entraînement'));heading.id='rb-training-confirm-title';
  dialog.setAttribute('aria-labelledby',heading.id);
  const close=el('button',tr('Fermer'));close.type='button';
  close.addEventListener('click',()=>dialog.close(),{signal});
  dialog.append(heading,el('p',name(p)),el('p',tr('Trésorerie : ')+money(data.treasury)+' → '+money(Number(data.treasury)-a.treasuryCost)),el('p',tr('Fatigue : ')+val(p.fatigue)+' → '+val(Number(p.fatigue)+a.fatigueCost)));
  for(const [key,label] of [['success',tr('Réussite')],['neutral',tr('Sans progression')],['injury',tr('Blessure')]])dialog.append(el('p',label+' : '+(a.probabilities[key]*100).toFixed(2)+' %'));
  const durations=Object.values(a.injuryDurations??{}).map(Number);
  if(durations.length)dialog.append(el('p',tr('Indisponibilité possible : ')+Math.min(...durations)+' à '+Math.max(...durations)+' h'));
  dialog.append(el('p',tr('Les coûts s’appliquent à toute tentative résolue. Aucun coût avant confirmation.')));if(data.enabled!==true)dialog.append(el('p',tr('Exécution actuellement verrouillée par le serveur.')));
  const confirm=el('button',tr('Confirmer'));confirm.disabled=!trainingEligible(p,a,data)||!trainingRequest;dialog.append(close,confirm);
  let submitting=false;
  dialog.addEventListener('cancel',event=>{if(submitting)event.preventDefault();});
  confirm.addEventListener('click',async()=>{
   if(submitting||data.enabled!==true||!trainingRequest)return;
   submitting=true;confirm.disabled=true;close.disabled=true;
   const state=el('p',tr('Résolution en cours…'));state.setAttribute('role','status');dialog.append(state);
   try{
    const reply=await trainingRequest.submit({playerId:p.id,eventCode:a.eventCode,csrf:data.csrf,enabled:data.enabled});
    if(signal?.aborted||!dialog.open)return;
    if(reply.status==='settled'){
     await renderTrainingResult(dialog,reply.result,{signal,injuryLabel:code=>label('injuries',code),onContinue:()=>{dialog.close();void refreshTrainingRoster();},onRetry:async()=>{dialog.close();if(!await refreshTrainingRoster())return;try{const response=await request('/api/club/training');if(!response.ok)throw Error();const fresh=await response.json();const player=players.find(x=>x.id===p.id),activity=fresh.activities?.find(x=>x.eventCode===a.eventCode);if(!signal?.aborted&&player&&activity&&trainingEligible(player,activity,fresh))trainingConfirmation(player,activity,fresh);}catch{if(!signal?.aborted)activityPanel.append(el('p',tr('Impossible de vérifier l’éligibilité.')));}}});
    }else{
     if(reply.status==='refused')void refreshTrainingRoster();
     state.textContent=reply.status==='unresolved'?tr('Commande non résolue. Réessayer uniquement cette même commande.'):reply.reason??tr('Commande refusée');
     confirm.textContent=tr('Récupérer la commande');confirm.disabled=reply.status!=='unresolved';close.disabled=false;
    }
   }catch{
    if(!signal?.aborted&&dialog.open){
     const message=el('p',english?'Unable to display the response. Refresh the roster before another attempt.':'Impossible d’afficher la réponse. Actualisez l’effectif avant une nouvelle tentative.');message.setAttribute('role','alert');
     const recover=el('button',english?'Close and refresh':'Fermer et actualiser');recover.type='button';recover.addEventListener('click',()=>{dialog.close();void refreshTrainingRoster();},{once:true});dialog.replaceChildren(message,recover);recover.focus();
    }
   }finally{submitting=false;}
  },{signal});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  signal?.addEventListener('abort',()=>{dialog.close();dialog.remove();},{once:true});
  page.append(dialog);dialog.showModal();close.focus();
 }
 async function renderTraining(p){
  const panel=el('section',undefined,'rb-player-panel');
  panel.append(el('h3',tr('Activités d’entraînement')),el('p',tr('Les entraînements réels sont actuellement verrouillés.')));
  activityPanel.replaceChildren(panel);
  try{
   const response=await request('/api/club/training');if(!response.ok)throw Error();
   const data=await response.json();if(signal?.aborted||!training||selected?.id!==p.id||!panel.isConnected)return;
   for(const a of data.activities??[]){
    const card=el('div',undefined,'rb-player-panel'),image=el('img');
    image.src='/static/training-'+a.id+'.webp';image.alt='';image.decoding='async';
    const label={strength:tr('Force'),agility:tr('Agilité'),movement:tr('Mouvement')}[a.id];
    card.append(image,el('h3',label));
    if(a.valid){const blockers=[];if(p.has_active_training_bonus)blockers.push(tr('Bonus actif'));if(p.medically_unavailable||p.status!=='active')blockers.push(tr('Joueur indisponible'));if(Number(p.fatigue)+a.fatigueCost>100)blockers.push(tr('Fatigue maximale dépassée'));if(Number(data.treasury)<a.treasuryCost)blockers.push(tr('Trésorerie insuffisante'));card.append(el('p',tr('Caractéristique : ')+val(p.effective?.[a.metric])+' → '+(p.effective?.[a.metric]==null?'—':val(Number(p.effective[a.metric])+a.bonus))),el('p',blockers.join(' · ')||tr('Exécution verrouillée par le serveur')));card.append(el('p',tr('Coût : ')+money(a.treasuryCost)+tr(' · Fatigue : +')+a.fatigueCost),el('p',tr('Bonus potentiel : +')+a.bonus),el('p',tr('Réussite : ')+(a.probabilities.success*100).toFixed(0)+' %'));}
    else card.append(el('p',tr('Configuration indisponible')));
    const b=el('button',tr('Entraîner'));b.disabled=!trainingEligible(p,a,data);b.addEventListener('click',()=>trainingConfirmation(p,a,data),{signal});card.append(b);if(a.valid){const preview=el('button',tr('Voir les conditions'));preview.type='button';preview.addEventListener('click',()=>trainingConfirmation(p,a,data),{signal});card.append(preview);}panel.append(card);
   }
  }catch{if(panel.isConnected)panel.append(el('p',tr('Configuration des entraînements indisponible.')));}
 }
 function render(){let list=players.filter(p=>(!position.value||p.position_id===position.value)&&(!status.value||p.status===status.value)&&name(p).toLocaleLowerCase('fr').includes(search.value.toLocaleLowerCase('fr')));if(sort)list.sort((a,b)=>{const x=sort==='name'?name(a):sort==='position_id'?label('positions',a.position_id):a[sort],y=sort==='name'?name(b):sort==='position_id'?label('positions',b.position_id):b[sort];return x==null?y==null?0:1:y==null?-1:dir*(typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'fr'));});if(!list.some(p=>p.id===selected?.id)){selected=list[0]??null;tab=0;}count.textContent=loaded?'Tous ('+list.length+'/'+players.length+')':'Chargement…';body.replaceChildren();for(const p of list){const tr=el('tr');tr.className=p.id===selected?.id?'selected':'';const n=el('button',name(p)+(training&&p.has_active_training_bonus?' · Bonus actif':''));n.type='button';n.setAttribute('aria-pressed',String(p.id===selected?.id));const choose=()=>{selected=p;tab=0;for(const row of body.rows){const active=row.dataset.player===p.id;row.classList.toggle('selected',active);row.querySelector('button').setAttribute('aria-pressed',String(active));}renderDetail();};tr.dataset.player=p.id;tr.addEventListener('click',choose,{signal});const nodes=[val(p.shirt_number),portrait(p,'rb-face'),n,label('positions',p.position_id),val(p.age),gauge(p.reputation),gauge(p.fatigue,true),morale(p.morale),money(p.salary)];for(const node of nodes){const td=el('td');if(typeof node==='string')td.textContent=node;else td.append(node);tr.append(td);}body.append(tr);}renderDetail();}
 for(const control of [position,status,search])control.addEventListener(control===search?'input':'change',render,{signal});render();if(teamTab==='training')showTraining();
 if(request)void(async()=>{try{const sr=await request('/api/session');if(!sr.ok)throw Error();const session=await sr.json();trainingRequest=createTrainingRequest({request,accountId:session.accountId});const cr=await request('/api/clubs/'+encodeURIComponent(session.clubId));if(!cr.ok)throw Error();const club=await cr.json();if(signal?.aborted)return;if(!Array.isArray(club.players))throw Error();await loadLabels();if(signal?.aborted)return;players=club.players;loaded=true;for(const v of new Set(players.map(p=>p.position_id).filter(Boolean)))option(position,v,label('positions',v));for(const v of new Set(players.map(p=>p.status).filter(Boolean)))option(status,v,v);render();}catch{if(!signal?.aborted){count.textContent='Effectif indisponible';detail.replaceChildren(el('p','Impossible de charger les joueurs.'));}}})();
}
export function unmount(){}
