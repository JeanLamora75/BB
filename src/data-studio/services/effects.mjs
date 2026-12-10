import {validateRecord} from './references.mjs';
const bad=message=>Object.assign(Error(message),{status:400});
export function previewEffect(input,state){
 const effect=validateRecord('effects',input);
 const key={health_delta:'health',health_restore:'health',strength_delta:'strength',reputation_delta:'reputation',treasury_delta:'treasury'}[effect.type];
 const value=state?.[key];
 if(!Number.isSafeInteger(value)||Math.abs(value)>2147483647||(key==='health'&&(value<0||value>100))||(key==='treasury'&&value<0))throw bad('État fictif invalide');
 let after=effect.type==='health_restore'?100:value+effect.value;
 if(key==='health')after=Math.max(0,Math.min(100,after));
 if(key==='treasury'&&after<0)throw bad('Trésorerie fictive insuffisante');
 if(!Number.isSafeInteger(after)||Math.abs(after)>2147483647)throw bad('Résultat hors limites');
 return {key,before:value,after,delta:after-value,duration_matches:effect.duration_matches,temporary:effect.duration_matches!==null};
}
