// Read-only overview: independent panels, bounded requests, no per-record dependency scan.
export function attachOverview({panel,api,config,allowedRow,incomplete,choose,openTranslations,openLab}){
 const q=k=>panel.querySelector('[data-'+k+']'),make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);return e;};
 const keys=['sponsors','items','objectives','events','effects','resolutions','conditions','triggers','regions','territories','destinations'];
 let generation=0,active=false;
 const action=(label,fn)=>{const b=make('button',label);b.type='button';b.className='secondary';b.onclick=fn;return b;};
 const lastTable=()=>{try{return localStorage.getItem('bb.ds.last-reference')}catch{return null}};
 function shortcuts(){const target=lastTable();q('resume').replaceChildren();if(keys.includes(target))q('resume').append(action('Reprendre : '+config[target].label,()=>choose(target)));else q('resume').append(make('p','Aucun référentiel précédent.'));}
 function leave(){active=false;generation++;}
 async function show(){
  active=true;const ticket=++generation,valid=()=>active&&ticket===generation;shortcuts();
  const lists=new Map();let failures=0,finished=0;const total=keys.length+1;
  q('freshness').textContent='Collecte en cours…';q('environment').textContent='Connexion aux référentiels en cours de vérification. Le Laboratoire utilise bb_test séparément.';
  q('references').replaceChildren();q('quality').replaceChildren(make('p','Collecte en cours…'));q('coverage').replaceChildren(make('p','Chargement…'));
  const cards=new Map();
  for(const key of keys){const card=make('section');card.className='ovr-card';card.dataset.reference=key;const count=make('strong','…');count.dataset.count='';card.append(make('h3',config[key].label),count,action('Ouvrir',()=>choose(key)));cards.set(key,count);q('references').append(card);}
  function progress(){if(!valid())return;finished++;q('freshness').textContent=finished===total?'Collecte terminée à '+new Date().toLocaleTimeString('fr-FR')+(failures?' · partielle ('+failures+' source(s) indisponible(s))':''):'Collecte '+finished+'/'+total;}
  function quality(){
   if(!valid())return;const area=q('quality');area.replaceChildren();
   const anomalies=make('section'),extras=make('section');anomalies.append(make('h3','Anomalies constatées'));extras.append(make('h3','Compléments facultatifs'));
   let n=0;
   for(const [key,all] of lists){const rows=all.filter(allowedRow);const archived=rows.filter(r=>r.archived).length;if(archived){n+=archived;anomalies.append(make('p',config[key].label+' : '+archived+' archivée(s) à corriger'));}
    for(const [field,descriptor] of Object.entries(config[key].fields)){if(!descriptor.relation||!lists.has(descriptor.relation))continue;const codes=new Set(lists.get(descriptor.relation).map(r=>r.code));const missing=rows.filter(r=>r[field]!=null&&r[field]!==''&&!codes.has(r[field]));if(missing.length){n+=missing.length;anomalies.append(make('p',config[key].label+' · '+descriptor.label+' : '+missing.length+' référence(s) introuvable(s)'));}}
    if(['sponsors','items'].includes(key)){const count=rows.filter(r=>incomplete(key,r)).length;const line=make('p',config[key].label+' : '+count+' fiche(s) à compléter');line.append(' ',action('Voir les manquants',()=>choose(key,'missing')));extras.append(line);}
   }
   if(!n)anomalies.append(make('p',lists.size===keys.length?'Aucune anomalie détectée dans le périmètre des relations et archives.':'Aucune anomalie constatée dans les sources chargées ; contrôle partiel.'));
   if(!lists.has('items')&&!lists.has('sponsors'))extras.append(make('p','Données non disponibles.'));
   for(const [key,fields] of [['sponsors',['logo_file']],['items',['icon_file','illustration_file']]])if(lists.has(key)){const rows=lists.get(key).filter(allowedRow);for(const field of fields){extras.append(make('p',config[key].label+' · '+field+' : '+rows.filter(r=>!!r[field]).length+'/'+rows.length+' associations'));}if(key==='items')extras.append(make('p','Illustration non associée avec icône associée : '+rows.filter(r=>!r.illustration_file&&r.icon_file).length));}
   extras.append(make('p','Associations déclarées uniquement ; présence et décodage des fichiers non contrôlés ici.'));
   area.append(anomalies,extras);
  }
  await Promise.all([...keys.map(async key=>{try{const rows=await api('/api/references/'+key);if(!valid())return;lists.set(key,rows);cards.get(key).textContent=String(rows.filter(allowedRow).length);q('environment').textContent='Lecture des référentiels confirmée par le service local. Laboratoire : bb_test séparé ; traductions : JSON locaux.';quality();}catch(e){if(!valid())return;failures++;cards.get(key).textContent='Indisponible';cards.get(key).title=e.message;}finally{progress();}}), (async()=>{try{const data=await api('/api/localization/business');if(!valid())return;const area=q('coverage');area.replaceChildren();for(const c of data.coverage){const box=make('section');box.className='ovr-card';box.append(make('h3',c.language.toUpperCase()),make('strong',c.total?Math.round(c.present/c.total*100)+' %':'N/A'),make('p',c.present+'/'+c.total+' présentes · '+(c.total-c.present)+' manquantes'));area.append(box);}area.append(make('p','Couverture du service ; repli exclu. Clés invalides : '+(data.invalidKeys??[]).length));}catch(e){if(!valid())return;failures++;q('coverage').replaceChildren(make('p','Indisponible : '+e.message));}finally{progress();}})()]);
  if(valid())quality();
 }
 q('refresh').onclick=show;q('translations').onclick=openTranslations;q('lab').onclick=openLab;
 return {show,leave};
}
