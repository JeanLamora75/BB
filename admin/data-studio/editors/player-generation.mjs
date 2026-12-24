const h=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;return e;};
const button=(label,fn)=>{const b=h('button',label);b.type='button';b.onclick=fn;return b;};
const field=(label,control)=>{const e=h('label');control.setAttribute('aria-label',label);e.append(h('span',label),control);return e;};
export async function openPlayerGeneration({api,afterCommit}){
 if(document.querySelector('dialog[data-player-generation]'))return;
 const opener=document.activeElement,dialog=h('dialog');dialog.dataset.playerGeneration='';dialog.setAttribute('aria-label','Générer des joueurs');
 const title=h('h2','Générer des joueurs'),status=h('p');status.setAttribute('role','status');
 const career=h('select');
 const careerLabels={beginner:'Débutant',experienced:'Expérimenté',veteran:'Vétéran',rising_star:'Étoile montante',star:'Star',superstar:'Superstar',legend:'Légende'};
 career.append(new Option('Sans expérience — 0 SPP',''),new Option('Aléatoire — distribution configurée','random'),...Object.entries(careerLabels).map(([id,label])=>new Option(label,id)));
 const rankLabel=xp=>careerLabels[catalogue.career.ranks[catalogue.career.thresholds.filter(t=>xp>=t).length]]??'—';
 const race=h('select'),position=h('select'),quantity=h('input'),ratio=h('input'),rounding=h('input');
 quantity.type=ratio.type='number';quantity.min=1;quantity.step=1;quantity.value=10;ratio.min=0;ratio.max=100;ratio.step=1;ratio.value=50;rounding.type='checkbox';
 const form=h('div');form.className='players-fields';
 const roundLabel=field('Accepter la répartition entière proposée',rounding);
 const summary=h('p'),preview=h('div');preview.className='players-generation-preview';
 const actions=h('div');actions.className='toolbar';
 let catalogue,batch,busy=false,uncertain=false,closed=false,completed=false;
 const pendingKey='bb.generation.pending-confirmation.v1';
 const request=(action,data)=>api('/api/players/generation/'+action,'POST',data);
 const label=e=>e.labels?.fr??e.id;
 const valid=()=>catalogue&&race.value&&position.value&&quantity.value!==''&&ratio.value!==''&&Number.isInteger(Number(quantity.value))&&Number(quantity.value)>=1&&Number(quantity.value)<=catalogue.limit&&Number.isInteger(Number(ratio.value))&&Number(ratio.value)>=0&&Number(ratio.value)<=100;
 const counts=()=>{const n=Number(quantity.value),percent=Number(ratio.value),male=Math.round(n*percent/100);return {male,female:n-male,adjusted:male*100!==n*percent};};
 function sync(){
  if(completed){close.disabled=false;return;}
  const v=valid(),c=v?counts():null;
  summary.textContent=c?c.male+' masculins / '+c.female+' féminins':'Paramètres incomplets ou invalides.';
  roundLabel.hidden=!c?.adjusted;
  for(const e of [race,position,career,quantity,ratio,rounding])e.disabled=busy||!!batch||uncertain;
  settings.disabled=busy||!!batch||uncertain||!catalogue;
  draw.disabled=busy||uncertain||!v||!!(c?.adjusted&&!rounding.checked);
  commit.disabled=busy||!batch;
  close.disabled=busy||uncertain;
  draw.textContent=batch?'Nouveau tirage':'Prévisualiser';
  commit.textContent=uncertain?'Vérifier / confirmer le même lot':'Confirmer le lot';
 }
 function render(){
  preview.replaceChildren();
  if(!batch)return;
  const r=batch.receipt.report;
  preview.append(h('p',r.requested+' demandés — '+r.created+' admissibles — '+r.excluded+' écartés. Aucun enregistrement préalable.'));
  if(r.excluded)showDiagnostics(preview,r.diagnostics);
  const table=h('table'),head=h('thead'),row=h('tr');
  for(const k of ['Nom','Sexe','Âge','Expérience','SPP','Matchs','Réputation','Taille','Poids','Naissance','MA/ST/AG/AV','Valeur','Compétences','Portrait'])row.append(h('th',k));head.append(row);table.append(head);
  const body=h('tbody');
  for(const p of batch.batch.players){const tr=h('tr');tr.dataset.playerId=p.id;
   for(const v of [p.first_name+' '+p.last_name,p.gender,p.age,rankLabel(p.xp),p.xp,p.matches_played,p.reputation,p.height_cm,p.weight_kg,p.birthplace_id,[p.ma,p.st,p.ag,p.av].join('/'),p.value,p.skills.join(', '),p.portrait_config?'Portrait composé et vérifié':'Indisponible'])tr.append(h('td',String(v)));
   const details=h('details');details.append(h('summary','Fiche complète'),h('pre',JSON.stringify(p,null,2)));tr.lastChild.append(details);body.append(tr);
  }table.append(body);preview.append(table);
 }
 function showDiagnostics(container,diagnostics){
  const details=h('details');details.append(h('summary','Diagnostics graphiques ('+diagnostics.length+')'));
  const list=h('ul');for(const d of diagnostics)list.append(h('li',d.gender+' — '+d.code+' — '+d.id));
  details.append(list);container.append(details);
 }
 function showReport(response,receipt){
  if(response.id!==receipt.id||response.quantity!==receipt.ids.length||JSON.stringify(response.ids)!==JSON.stringify(receipt.ids))throw Error('Réponse non reconnue');
  const r=response.report;
  if(receipt.report?.version===2){
   if(!r||JSON.stringify(r)!==JSON.stringify(receipt.report)||r.created!==response.quantity||r.male+r.female!==r.created||r.requested!==r.created+r.excluded)throw Error('Compte rendu non reconnu');
  }else if(Object.hasOwn(receipt,'report')){
   if(!r||!['created','male','female','portraitsPending'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<=response.quantity&&r[k]===receipt.report[k])||r.created!==response.quantity||r.male+r.female!==r.created)throw Error('Compte rendu non reconnu');
  }else if(r!==null)throw Error('Compte rendu historique non reconnu');
  sessionStorage.removeItem(pendingKey);uncertain=false;batch=null;completed=true;
  title.textContent='Compte rendu de génération';dialog.setAttribute('aria-label','Compte rendu de génération');
  form.hidden=true;summary.hidden=true;preview.replaceChildren();
  status.textContent=response.quantity===0?'Aucun joueur créé : aucun portrait admissible.':response.replayed?'Confirmation récupérée — aucun nouveau joueur créé.':'Lot admissible confirmé et enregistré.';
  const report=h('dl');report.dataset.generationReport='';
  const item=(label,value)=>{report.append(h('dt',label),h('dd',String(value)));};
  item('Joueurs créés',response.quantity);
  if(r?.version===2){item('Joueurs demandés',r.requested);item('Masculins demandés',r.requestedMale);item('Féminins demandés',r.requestedFemale);item('Masculins créés',r.male);item('Féminins créés',r.female);item('Joueurs écartés',r.excluded);if(r.excluded)showDiagnostics(preview,r.diagnostics);}
  else if(r){item('Masculins',r.male);item('Féminins',r.female);item('Portraits restant à générer',r.portraitsPending);}
  else preview.append(h('p','Reçu historique : répartition et portraits indisponibles dans le compte rendu.'));
  preview.append(report);actions.replaceChildren(close);close.textContent='Terminer';close.focus();
 }
 async function run(fn){if(busy||closed)return;busy=true;sync();try{await fn();}catch(e){if(!closed)status.textContent=e.message;}finally{busy=false;if(!closed)sync();}}
 const settings=button('Paramètres de carrière',()=>run(async()=>{
  const {config,revision}=await api('/api/players/career-config','GET');
  const panel=h('dialog');panel.setAttribute('aria-label','Paramètres de carrière');
  const message=h('p');message.setAttribute('role','status');
  const controls=[];
  const number=(label,value,step,set)=>{const n=h('input');n.type='number';n.step=step;n.min=0;n.value=value;controls.push(()=>{if(n.value===''||!n.checkValidity())throw Error('Valeur invalide : '+label);set(Number(n.value));});return field(label,n);};
  panel.append(h('h2','Paramètres de carrière'),h('p','Les modifications concernent uniquement les futures générations.'));
  for(const l of config.levels){
   const group=h('fieldset');group.append(h('legend',careerLabels[l.id]));
   group.append(number('Distribution (%)',l.weight/10,'0.1',v=>l.weight=Math.round(v*10)),number('Matchs minimum',l.matches.min,1,v=>l.matches.min=v),number('Matchs maximum',l.matches.max,1,v=>l.matches.max=v),number('Âge minimum',l.age.min,1,v=>l.age.min=v),number('Âge maximum',l.age.max,1,v=>l.age.max=v),number('Séquelles (%)',l.sequelaPercent,1,v=>l.sequelaPercent=v));panel.append(group);
  }
  const events=['Passes réussies','Interceptions','Sorties','Touchdowns','MVP'];
  for(const [id,weights] of Object.entries(config.eventWeights)){
   const group=h('fieldset');group.append(h('legend',label(catalogue.positions.find(p=>p.id===id)??{id})));
   weights.forEach((v,i)=>group.append(number(events[i]+' (%)',v,1,n=>weights[i]=n)));panel.append(group);
  }
  const rep=h('fieldset');rep.append(h('legend','Réputation'));
  const repLabels={touchdowns:'Touchdowns',interceptions:'Interceptions',casualties:'Sorties',mvp_awards:'MVP'};
  for(const [key,v] of Object.entries(config.reputation))rep.append(number(repLabels[key],v,1,n=>config.reputation[key]=n));panel.append(rep);
  const secondary=h('fieldset');secondary.append(h('legend','Statistiques secondaires'));
  const secondaryLabels={catchBase:'Réceptions : probabilité de base (%)',catchCap:'Réceptions : plafond (%)',knockoutBase:'KO : probabilité de base (%)',knockoutCap:'KO : plafond (%)',ejectionPercent:'Expulsions par match (%)',killPercent:'Morts par sortie (%)'};
  secondary.append(h('p','Réceptions et KO : base augmentée de la pondération du poste, limitée au plafond.'));
  for(const [key,v] of Object.entries(config.secondary))secondary.append(number(secondaryLabels[key],v,1,n=>config.secondary[key]=n));
  panel.append(secondary);
  const payroll=h('fieldset');payroll.append(h('legend','Salaires et moral'));
  payroll.append(number('Taux salarial (%)',config.payroll.salaryRatePercent,'0.01',v=>config.payroll.salaryRatePercent=v),number('Majoration maximale de réputation (%)',config.payroll.maxReputationBonusPercent,'0.01',v=>config.payroll.maxReputationBonusPercent=v),number('Période de paiement (heures réelles)',config.payroll.periodHours,1,v=>config.payroll.periodHours=v));
  payroll.append(h('p','Le salaire réel des joueurs ne change pas automatiquement. La période modifiée s’appliquera aux prochaines échéances selon le service de paiement.'));
  panel.append(payroll,message);
  const cancel=button('Annuler',()=>panel.close());
  const save=button('Enregistrer',async()=>{save.disabled=cancel.disabled=true;try{controls.forEach(read=>read());await api('/api/players/career-config','PUT',{config,revision});status.textContent='Paramètres de carrière enregistrés.';panel.close();}catch(e){message.textContent=e.message;}finally{save.disabled=cancel.disabled=false;}});
  panel.append(save,cancel);panel.addEventListener('cancel',e=>{if(save.disabled)e.preventDefault();});panel.addEventListener('close',()=>panel.remove(),{once:true});document.body.append(panel);panel.showModal();
 }));
 const draw=button('Prévisualiser',()=>run(async()=>{
  if(batch){await request('cancel',{id:batch.batch.id});batch=null;render();}
  const c=counts(),data={race:race.value,position:position.value,quantity:Number(quantity.value),malePercent:Number(ratio.value)};
  if(c.adjusted)data.confirmedMale=c.male;
  if(career.value)data.careerRank=career.value;
  batch=await request('preview',data);render();status.textContent=batch.batch.players.length?'Lot admissible prêt à confirmer.':'Aucun portrait admissible : la confirmation ne créera aucun joueur.';
 }));
 const commit=button('Confirmer le lot',()=>run(async()=>{
  sessionStorage.setItem(pendingKey,JSON.stringify(batch.receipt));
  uncertain=true;status.textContent='Confirmation en cours…';
  try{const receipt=await request('confirm',{receipt:batch.receipt});showReport(receipt,batch.receipt);
  }catch(e){if(e.status===409&&['REFERENCES_CHANGED','GENERATION_MIGRATION_REQUIRED'].includes(e.message)){sessionStorage.removeItem(pendingKey);uncertain=false;status.textContent=e.message==='GENERATION_MIGRATION_REQUIRED'?'Migration du registre requise avant confirmation.':'Référentiels modifiés : annulez ou retirez au sort.';return;}throw e;}
 }));
 const close=button('Annuler',()=>run(async()=>{if(completed){dialog.close();afterCommit();return;}if(batch)await request('cancel',{id:batch.batch.id});batch=null;dialog.close();}));
 function positions(){position.replaceChildren();for(const p of catalogue.positions.filter(p=>catalogue.profiles.some(x=>x.race===race.value&&x.position===p.id)))position.append(new Option(label(p),p.id));rounding.checked=false;sync();}
 race.onchange=positions;for(const e of [position,quantity,ratio])e.oninput=()=>{rounding.checked=false;sync();};rounding.onchange=sync;
 form.append(field('Race',race),field('Poste',position),field('Expérience',career),field('Quantité',quantity),field('Pourcentage masculin',ratio),roundLabel);
 actions.append(settings,draw,commit,close);dialog.append(title,form,summary,status,preview,actions);
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy&&!uncertain)close.click();});
 dialog.addEventListener('close',()=>{closed=true;dialog.remove();if(opener?.isConnected)opener.focus();},{once:true});
 document.body.append(dialog);dialog.showModal();sync();
 await run(async()=>{
  const pending=sessionStorage.getItem(pendingKey);
  if(pending){
   const receipt=JSON.parse(pending);
   uncertain=true;
   const retry=button('Vérifier la confirmation précédente',()=>run(async()=>{
    try{const result=await request('confirm',{receipt});showReport(result,receipt);
    }catch(e){if(e.status===409&&e.message==='PREVIEW_EXPIRED'){sessionStorage.removeItem(pendingKey);uncertain=false;retry.remove();status.textContent='Lot non confirmé : aperçu expiré. Rouvrez le formulaire.';}else throw e;}
   }));
   actions.append(retry);status.textContent='Une confirmation précédente reste à vérifier.';return;
  }
  catalogue=await request('catalogue',{});quantity.max=catalogue.limit;for(const r of catalogue.races)race.append(new Option(label(r),r.id));positions();});
}
