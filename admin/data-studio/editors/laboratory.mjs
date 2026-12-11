export function attachLaboratory({panel,api,status,contentLanguage}){
 const q=k=>panel.querySelector('[data-'+k+']');let busy=false,last=null,previous=null,journal=[];
 const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);return e;};
 const actions={create:'Nouvelle session',view:'Reprendre',event:'Bagarre',login:'Connexion',consume:'Potion',equip:'Équiper',unequip:'Déséquiper',accept:'Accepter contrat',fact:'Ajouter un fait',validate:'Valider match'};
 const pendingKey='bb-lab-v2-pending-consumption';
 const prefix=q('prefix');prefix.value=localStorage.getItem('bb-lab-v2-session')??'';
 function paint(){
  if(!last)return;const p=last,t=(k,params={})=>contentLanguage.message(k,params).text;
  q('team').textContent=t('laboratory.team')+' · '+t('laboratory.character');
  const s=p.state.effective;
  const values=[['MA',s.ma],['ST',s.st],['AG',s.ag],['AV',s.av],['Popularité personnage',s.popularity],['Fatigue',s.fatigue],['Moral',s.morale],['Popularité coach',s.coach_popularity],['Trésorerie équipe',p.state.treasury]];
  const state=q('state');state.replaceChildren();for(const [label,value] of values){const card=make('div');card.append(make('span',label),make('strong',value??'Non disponible'));state.append(card);}
  q('inventory').textContent=t('laboratory.potions',{count:p.stock})+' · '+t(p.talisman.equipped?'laboratory.equipped':'laboratory.unequipped');
  const active=q('active');active.replaceChildren(make('p','Blessures : '+(p.state.injuries?.join(', ')||'Aucune')),make('p','Effets actifs : '+(p.state.active?.length??'Non disponible')));
  for(const a of p.state.active??[])active.append(make('p',[a.metric,a.delta,a.modality,a.source].filter(x=>x!=null).join(' · ')));
  const matches=q('matches');matches.replaceChildren();for(const m of p.matches)matches.append(make('p','Match '+m.number+' · '+(m.validated?'Validé':'Non validé')));if(!p.matches.length)matches.append(make('p','Aucun match'));
  const notify=q('localized-notifications');notify.replaceChildren();
  for(const n of p.notifications){const row=document.createElement('p');row.textContent=contentLanguage.label(n.message_key)+' · '+n.date+' · '+t(n.read_at?'laboratory.read':'laboratory.unread');notify.append(row);}
  const contracts=q('localized-contracts');contracts.replaceChildren();
  for(const c of p.contracts){const row=document.createElement('p');row.textContent=contentLanguage.label('test.sponsor')+' · '+contentLanguage.label('test.objective')+' · '+t('laboratory.progress',{count:c.progress})+' · '+t('objectives.skull_pact.reward',{amount:c.reward_paid})+' · '+t(c.settled?'laboratory.settled':'laboratory.pending');contracts.append(row);}
 }
 function show(p,action){if(last?.prefix!==p.prefix){previous=null;journal=[];}else previous=last;last=p;prefix.value=p.prefix;localStorage.setItem('bb-lab-v2-session',p.prefix);paint();q('environment').textContent='bb_test — garde serveur validée pour la dernière réponse. Fixtures de qualification uniquement.';
 const delta=q('delta');delta.replaceChildren();if(previous){const old=previous.state.effective,now=p.state.effective;for(const k of ['ma','st','ag','av','popularity','fatigue','morale','coach_popularity'])if(old[k]!==now[k])delta.append(make('p',k+' : '+(old[k]??'Inconnu')+' → '+(now[k]??'Inconnu')));for(const [k,a,b] of [['Trésorerie',previous.state.treasury,p.state.treasury],['Stock potion',previous.stock,p.stock],['Talisman équipé',previous.talisman.equipped,p.talisman.equipped]])if(a!==b)delta.append(make('p',k+' : '+a+' → '+b));if(!delta.children.length)delta.append(make('p','Aucune variation des indicateurs comparés.'));}else delta.append(make('p','Premier état confirmé de cette session.'));
 journal.unshift({action,reason:p.reason,trace:p.trace?.length??0});journal=journal.slice(0,100);q('journal').replaceChildren(...journal.map(x=>make('li',(actions[x.action]??x.action)+' · '+(x.reason??'Réponse confirmée')+' · '+x.trace+' trace(s)')));
 q('detail').textContent=JSON.stringify({blessures:p.state.injuries,effets:p.state.active,talisman:p.talisman,contrats:p.contracts,matchs:p.matches,notifications:p.notifications,raison:p.reason,trace:p.trace},null,2);}
 function pendingNotice(){const pending=JSON.parse(localStorage.getItem(pendingKey)||'null');q('pending').hidden=!pending;q('pending').textContent=pending?'Consommation en attente : '+pending.prefix+' — reprendre cette session et relancer Potion pour rejouer la même demande.':'';}
 pendingNotice();q('copy').onclick=async()=>{try{await navigator.clipboard.writeText(q('detail').textContent);status('JSON copié.');}catch(e){status('Copie indisponible : '+e.message,true);}};
 contentLanguage.subscribe(paint);
 async function run(action){if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);q('operation').textContent='Action en cours : '+actions[action];try{let payload={action,prefix:prefix.value,date:q('date').value,force:q('force').checked,face:q('face').value?Number(q('face').value):null,match:Number(q('match').value),factKey:q('fact').value,homologated:q('homologated').checked};
 if(action==='create'&&localStorage.getItem(pendingKey)){if(!confirm('Une consommation reste à confirmer. Abandonner explicitement sa demande de rejeu et créer une nouvelle session ?'))return;localStorage.removeItem(pendingKey);pendingNotice();}
 if(action==='consume'){
  const pending=JSON.parse(localStorage.getItem(pendingKey)||'null');
  if(pending&&pending.prefix!==payload.prefix)throw Error('Une consommation reste à confirmer dans la session '+pending.prefix);
  payload=pending??{...payload,requestId:crypto.randomUUID()};
  localStorage.setItem(pendingKey,JSON.stringify(payload));
 }
 const p=await api('/api/laboratory','POST',payload);
 if(action==='consume')localStorage.removeItem(pendingKey);
 show(p,action);q('operation').textContent='Réponse confirmée : '+actions[action]+(p.reason?' · '+p.reason:'');status('Laboratoire : réponse confirmée.');}catch(e){q('operation').textContent='Erreur ou réponse incertaine : '+e.message;status(e.message+(action==='consume'?' — Recliquer sur Potion pour rejouer la même demande.':''),true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);pendingNotice();if(q('operation').textContent.startsWith('Action en cours'))q('operation').textContent='Action annulée.';}}
 for(const b of panel.querySelectorAll('[data-action]'))b.onclick=()=>run(b.dataset.action);
}
