const attributes=['ma','st','ag','av'];
const gauges=['fatigue','morale','reputation'];
export function effectivePlayer(player,now=Date.now()){
 const {active_effects:effects=[],...base}=player;
 if(!Array.isArray(effects))throw Error('Effets actifs invalides');
 const effective=Object.fromEntries([...attributes,...gauges].filter(k=>Number.isFinite(base[k])).map(k=>[k,base[k]]));
 const skills=Array.isArray(base.skills)?[...base.skills]:null;
 const temporaryInjuries=[];
 let medicallyUnavailable=base.injury_until!=null&&Date.parse(base.injury_until)>now;
 for(const effect of effects){
  if(!effect||effect.target!=='character')throw Error('Effet joueur invalide');
  if(!isEffectCurrent(effect,now))continue;
  if(effect.type==='stat_delta'){
   if(!Number.isSafeInteger(effect.delta))throw Error('Variation invalide');
   const metric=effect.metric==='popularity'?'reputation':effect.metric;
   if(![...attributes,...gauges].includes(metric))throw Error('Caractéristique invalide');
   if(Object.hasOwn(effective,metric))effective[metric]+=effect.delta;
  }else if(effect.type==='medical_unavailability'){
   medicallyUnavailable=true;
   if(effect.origin==='training'&&typeof effect.injury_code==='string')temporaryInjuries.push({code:effect.injury_code,expires_at:effect.expires_at});
  }
  else if(effect.type==='skill_add'||effect.type==='skill_remove'){
   if(typeof effect.reference_code!=='string')throw Error('Compétence invalide');
   if(skills){const i=skills.indexOf(effect.reference_code);if(effect.type==='skill_add'&&i<0)skills.push(effect.reference_code);if(effect.type==='skill_remove'&&i>=0)skills.splice(i,1);}
  }else throw Error('Type d’effet actif invalide');
 }
 for(const k of Object.keys(effective)){
  if(!Number.isSafeInteger(effective[k]))throw Error('Valeur effective invalide');
  effective[k]=attributes.includes(k)?Math.max(1,effective[k]):Math.max(0,Math.min(100,effective[k]));
 }
 return {...base,effective,effective_skills:skills,medically_unavailable:medicallyUnavailable,temporary_injuries:temporaryInjuries};
}

export function isTrainingBonus(e){return e.origin==='training'&&e.target==='character'&&e.type==='stat_delta'&&['ma','st','ag'].includes(e.metric)&&e.delta>0;}

export function hasActiveTrainingBonus(player,now=Date.now()){
 const effects=player.active_effects??[];
 if(!Array.isArray(effects))throw Error('Effets actifs invalides');
 return effects.some(e=>isTrainingBonus(e)&&isEffectCurrent(e,now));
}

export function assertTrainingAvailability(player,now=Date.now()){
 if(hasActiveTrainingBonus(player,now))throw Object.assign(Error('Bonus d’entraînement déjà actif'),{status:409,code:'active_training_bonus'});
 if(player.status!=='active'||effectivePlayer(player,now).medically_unavailable)throw Object.assign(Error('Joueur indisponible'),{status:409,code:'player_unavailable'});
}

// Pure lifecycle helper. Invoke only after authoritative admissible match validation,
// under the same club lock and exactly-once match settlement boundary.
export function expireTrainingBonuses(player){
 const effects=player.active_effects??[];
 if(!Array.isArray(effects))throw Error('Effets actifs invalides');
 return {...player,active_effects:effects.filter(e=>!isTrainingBonus(e))};
}

export function isEffectCurrent(effect,now=Date.now()){
 if(!effect||!Number.isFinite(now))throw Error('Effet ou horloge invalide');
 if(effect.modality!=='hours')return true;
 const expiry=Date.parse(effect.expires_at);
 if(!Number.isFinite(expiry))throw Error('Échéance invalide');
 return expiry>now;
}

export function pruneExpiredHourlyEffects(player,now=Date.now()){
 const effects=player.active_effects??[];
 if(!Array.isArray(effects))throw Error('Effets actifs invalides');
 return {...player,active_effects:effects.filter(e=>isEffectCurrent(e,now))};
}
