export function validateDomain(d,table,r,bad){
 const fail=m=>{throw bad(m);};
 if(table==='conditions'){
  const f=d.stats[r.target]?.[r.metric];if(!f)fail('Donnée incompatible avec la cible');
  const v=JSON.parse(r.value),kind=f[2];
  if(['integer','gauge','counter'].includes(kind)){
   if(!Number.isSafeInteger(v)||(kind==='gauge'&&(v<0||v>100))||(kind==='counter'&&v<0))fail('Valeur numérique hors domaine');
   if(!['eq','ne','lt','lte','gt','gte'].includes(r.operator))fail('Opérateur numérique invalide');
  }else if(['skill','injury','item'].includes(kind)){
   if(!['contains','not_contains'].includes(r.operator)||typeof v!=='string')fail('Condition de présence requise');
   if(kind==='skill'&&!Object.hasOwn(d.skills,v)||kind==='injury'&&!Object.hasOwn(d.injuries,v)||kind==='item'&&!/^[a-z][a-z0-9_]{0,79}$/.test(v))fail('Référence inconnue');
  }else{
   if(!['eq','ne'].includes(r.operator))fail('Opérateur d’égalité requis');
   if(kind==='boolean'?typeof v!=='boolean':typeof v!=='string'||!v.trim())fail('Type de valeur incompatible');
   if(kind==='status'&&!Object.hasOwn(d.statuses,v))fail('État inconnu');
   if(kind==='reference'&&r.target==='character'&&['race','role'].includes(r.metric)&&!Object.hasOwn(r.metric==='race'?d.races:d.positions,v))fail('Référence inconnue : '+v);
  }
 }
 if(table==='effects'){
  if(r.target==='all_characters'&&(r.type!=='stat_delta'||!['fatigue','morale'].includes(r.metric)||r.modality!=='instant'||!Number.isSafeInteger(r.value)||r.reference_code!==null))fail('Effet collectif incompatible');
  const numeric=r.type==='stat_delta',item=r.type.startsWith('item_'),skill=r.type.startsWith('skill_'),injury=r.type.startsWith('injury_');
  if(r.type==='medical_unavailability'){if(r.target!=='character'||r.metric!==null||r.reference_code!==null||r.value!==null||r.modality!=='hours')fail('Indisponibilité médicale incompatible');}
  else if(numeric){
   if(!d.modifiable[r.target]?.includes(r.metric)||!Number.isSafeInteger(r.value)||r.reference_code!==null)fail('Variation incompatible');
  }else{
   if(r.metric!==null||!r.reference_code)fail('Référence obligatoire, sans métrique');
   if(item){if(r.target!=='team'||!Number.isSafeInteger(r.value)||r.value<=0||!/^[a-z][a-z0-9_]{0,79}$/.test(r.reference_code))fail('Quantité ou objet invalide');}
   else if(!(skill||injury)||r.target!=='character'||r.value!==null||skill&&!Object.hasOwn(d.skills,r.reference_code)||injury&&!Object.hasOwn(d.injuries,r.reference_code))fail('Référence ou cible incompatible');
   if(r.type==='injury_remove'&&r.reference_code==='dead')fail('Le décès ne peut pas être traité');
  }
  if(['matches','days','hours'].includes(r.modality)?!Number.isSafeInteger(r.duration)||r.duration<1:r.duration!==null)fail('Durée incompatible');
  if((r.modality==='condition')!==(r.duration_condition_code!==null))fail('Condition de maintien incompatible');
  if((item||injury||numeric&&r.metric==='treasury')&&r.modality!=='instant')fail('Effet transactionnel ou blessure : modalité immédiate');
  if(skill&&r.modality==='instant')fail('Compétence : préciser la modalité');
 }
 if(table==='objectives'){
  if(!d.metrics[r.metric]?.targets.includes(r.target))fail('Métrique incompatible avec la cible');
  if((r.period==='matches')!==(r.period_matches!==null))fail('Nombre de matchs requis uniquement pour une période multi-matchs');
 }
}
