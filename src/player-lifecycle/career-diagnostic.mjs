import {experience,validateProgression,sportingValue} from './progression.mjs';
export function careerDiagnostic(player,profile,skills){
 const warnings=[];
 if(!profile)return ['Profil sportif absent ou inconnu : contrôle incomplet.'];
 try{validateProgression(player.progression,player.xp);}catch{return ['Historique de progression incompatible avec les SPP ou les jets enregistrés.'];}
 const applied=player.progression.applied;
 if(applied.length+player.progression.pending.length<experience(player.xp).level)warnings.push('Paliers atteints sans historique enregistré.');
 try{
  if(player.value!==sportingValue(profile,player.progression,skills))warnings.push('Valeur sportive différente de la valeur théorique.');
 }catch{warnings.push('Améliorations incompatibles avec le profil sportif.');}
 for(const k of ['ma','st','ag','av']){
  const expected=profile[k]+applied.filter(e=>e.choice.type==='stat'&&e.choice.id===k).length;
  if(player[k]!==expected)warnings.push(k.toUpperCase()+' différent de la caractéristique théorique.');
 }
 const expected=new Set([...profile.skills,...applied.filter(e=>e.choice.type==='skill').map(e=>e.choice.id)]);
 if(!Array.isArray(player.skills)||player.skills.length!==expected.size||player.skills.some(s=>!expected.has(s)))warnings.push('Compétences différentes du profil et des améliorations enregistrées.');
 return warnings;
}
