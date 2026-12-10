export function attachLaboratory({panel,api,status,contentLanguage}){
 const q=k=>panel.querySelector('[data-'+k+']');let busy=false,last=null;
 const pendingKey='bb-lab-v2-pending-consumption';
 const prefix=q('prefix');prefix.value=localStorage.getItem('bb-lab-v2-session')??'';
 function paint(){
  if(!last)return;const p=last,t=(k,params={})=>contentLanguage.message(k,params).text;
  q('team').textContent=t('laboratory.team')+' · '+t('laboratory.character');
  const s=p.state.effective,fr=contentLanguage.language==='fr';q('state').textContent=['MA '+s.ma,'ST '+s.st,'AG '+s.ag,'AV '+s.av,t('laboratory.popularity',{amount:s.popularity}),t('laboratory.fatigue',{amount:s.fatigue}),t('laboratory.morale',{amount:s.morale}),t('laboratory.coach_popularity',{amount:s.coach_popularity}),t('laboratory.treasury',{amount:p.state.treasury}),t('laboratory.potions',{count:p.stock}),t(p.talisman.equipped?'laboratory.equipped':'laboratory.unequipped')].join(' · ');
  const notify=q('localized-notifications');notify.replaceChildren();
  for(const n of p.notifications){const row=document.createElement('p');row.textContent=contentLanguage.label(n.message_key)+' · '+n.date+' · '+t(n.read_at?'laboratory.read':'laboratory.unread');notify.append(row);}
  const contracts=q('localized-contracts');contracts.replaceChildren();
  for(const c of p.contracts){const row=document.createElement('p');row.textContent=contentLanguage.label('test.sponsor')+' · '+contentLanguage.label('test.objective')+' · '+t('laboratory.progress',{count:c.progress})+' · '+t('objectives.skull_pact.reward',{amount:c.reward_paid})+' · '+t(c.settled?'laboratory.settled':'laboratory.pending');contracts.append(row);}
 }
 function show(p){last=p;prefix.value=p.prefix;localStorage.setItem('bb-lab-v2-session',p.prefix);paint();q('detail').textContent=JSON.stringify({blessures:p.state.injuries,effets:p.state.active,talisman:p.talisman,contrats:p.contracts,matchs:p.matches,notifications:p.notifications,raison:p.reason,trace:p.trace},null,2);}
 contentLanguage.subscribe(paint);
 async function run(action){if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{let payload={action,prefix:prefix.value,date:q('date').value,force:q('force').checked,face:q('face').value?Number(q('face').value):null,match:Number(q('match').value),factKey:q('fact').value,homologated:q('homologated').checked};
 if(action==='create')localStorage.removeItem(pendingKey);
 if(action==='consume'){
  const pending=JSON.parse(localStorage.getItem(pendingKey)||'null');
  if(pending&&pending.prefix!==payload.prefix)throw Error('Une consommation reste à confirmer dans la session '+pending.prefix);
  payload=pending??{...payload,requestId:crypto.randomUUID()};
  localStorage.setItem(pendingKey,JSON.stringify(payload));
 }
 const p=await api('/api/laboratory','POST',payload);
 if(action==='consume')localStorage.removeItem(pendingKey);
 show(p);}catch(e){status(e.message+(action==='consume'?' — Recliquer sur Potion pour rejouer la même demande.':''),true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);}}
 for(const b of panel.querySelectorAll('[data-action]'))b.onclick=()=>run(b.dataset.action);
}
