const types={daily:'Connexion quotidienne',consume:'Consommation d’un objet',equip:'Équipement d’un objet',match_validated:'Validation d’un match',training:'Entraînement',has_active_training_bonus:'Bonus d’entraînement actif',eligible:'Personnage éligible',active:'Personnage actif',tavern_accessible:'Taverne accessible',in_match:'En match',severely_injured:'Gravement blessé',health:'Santé',strength:'Force',reputation:'Réputation',treasury:'Trésorerie',opponent_deaths:'Morts adverses homologuées',eq:'=',ne:'≠',lt:'<',lte:'≤',gt:'>',gte:'≥',true:'Oui',false:'Non'};
export const businessValue=v=>types[String(v)]??String(v??'');
const suffixes={brawl:'Bagarre à la taverne',potion:'Potion de soin',talisman:'Talisman',daily:'Connexion quotidienne',eligible:'Personnage éligible',event:'Bagarre à la taverne',sponsor:'Guilde des Bouchers',objective:'Le Pacte du Crâne'};
export function qualificationGroup(code){const m=/^(lab|tr|qa|qm|uiq)_[a-f0-9]{12,32}(?:_|$)/.exec(code??'');return m?{id:m[0].replace(/_$/,''),label:'Test '+m[1].toUpperCase()+' · '+m[0].split('_')[1].slice(0,8)}:null;}
export function nameKey(table,r){return r.name_key||table+'.'+r.code+'.name';}
export function describe(table,r){
 const v=r.value,sign=Number(v)>0?'+':'';
 switch(table){
 case 'regions':case 'territories':return r.reference_name||r.code;
 case 'destinations':return r.american_name||r.code;
 case 'triggers':return businessValue(r.type);
 case 'conditions':return [businessValue(r.metric),businessValue(r.operator),businessValue(r.value)].join(' ');
 case 'effects':if(r.type==='medical_unavailability')return 'Indisponibilité médicale · '+r.duration+' h';if(r.type==='stat_delta')return r.target+' · '+businessValue(r.metric)+' '+sign+v+' · '+(r.modality??'');if(r.reference_code)return r.type+' · '+r.reference_code+(v===null?'':' ×'+v);return ({health_delta:'Santé',health_restore:'Restauration de santé',strength_delta:'Force',reputation_delta:'Réputation',treasury_delta:'Trésorerie'}[r.type]??'Effet')+' '+sign+v+(r.duration_matches?' · '+r.duration_matches+' matchs':'');
 case 'resolutions':{const q=qualificationGroup(r.code),suffix=q?r.code.slice(q.id.length+1):'';return (suffixes[suffix]??'Résolution')+' · '+(r.method==='dice'?'D'+r.dice_sides:r.method==='weighted'?'Pondérée':'Fixe');}
 default:{const q=qualificationGroup(r.code),suffix=q?r.code.slice(q.id.length+1):'';return suffixes[suffix]??({events:'Événement',items:r.kind==='equipment'?'Équipement':'Consommable',sponsors:'Sponsor',objectives:'Objectif'}[table]??'Contenu')+' sans nom';}
 }
}
export function businessLabel(table,r,language,{technical=false}={}){
 const key=nameKey(table,r),t=language.message(key,{},true);
 const name=t.source!==null&&!t.invalid?t.text:describe(table,r);
 const q=qualificationGroup(r.code);
 return name+(t.missing&&r.name_key?' [traduction manquante'+(t.source?' · '+t.source.toUpperCase():'')+']':'')+(q?' · '+q.label:'')+(technical?' · '+r.code:'');
}
export function generatedCode(table,id=crypto.randomUUID()){return table.slice(0,3)+'_'+id.replaceAll('-','');}
export function searchableSelect(select,options,label,preferred=''){
 const wrap=document.createElement('div');wrap.className='relation-picker';
 const search=document.createElement('input');search.type='search';search.placeholder='Rechercher par nom…';search.setAttribute('aria-label','Rechercher '+label);
 const count=document.createElement('small');count.className='hint';
 const empty=select.options[0]?.textContent??'— Choisir —';
 const fill=()=>{
  const selected=select.value||preferred,term=search.value.toLocaleLowerCase('fr');
  const matches=options.filter(o=>(o.label+' '+o.code).toLocaleLowerCase('fr').includes(term));
  const chosen=options.find(o=>o.code===selected);
  if(chosen&&!matches.includes(chosen))matches.unshift(chosen);
  select.replaceChildren(new Option(empty,''),...matches.map(o=>new Option(o.label,o.code)));select.value=selected;
  count.textContent=matches.length+' choix';
 };
 search.oninput=fill;select.addEventListener('change',()=>{preferred=select.value;});
 wrap.append(search,select,count);fill();return wrap;
}
