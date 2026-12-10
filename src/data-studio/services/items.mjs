import {getResolution,drawResolution} from './resolutions.mjs';
import {simulateResolution,validateState,snapshot} from './simulation.mjs';
const bad=m=>Object.assign(Error(m),{status:400});
const validCode=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
const int=n=>Number.isInteger(n)&&n>=-2147483647&&n<=2147483647;
export function validateInstance(input,item){
 if(!input||!validCode(input.code)||input.item_code!==item.code||input.resolution_code!==item.resolution_code||typeof input.equipped!=='boolean')throw bad('Exemplaire fictif invalide');
 const outcome=input.initial_outcome_code,delta=input.applied_delta;
 if(outcome===null){if(delta!==null||input.equipped)throw bad('Exemplaire non identifié incohérent');}
 else if(!validCode(outcome)||!int(delta))throw bad('Résultat initial invalide');
 return {code:input.code,item_code:item.code,resolution_code:item.resolution_code,initial_outcome_code:outcome,applied_delta:delta,equipped:input.equipped};
}
export function equipmentSnapshot(state,instance){
 const s=snapshot(validateState(state));const equipment_delta=instance?.equipped?instance.applied_delta:0;
 const effective_strength=s.strength+equipment_delta;
 if(!int(effective_strength))throw bad('Force équipée hors limites');
 return {...s,equipment_delta,effective_strength};
}
export async function previewItem(db,input,random=Math.random){
 if(!validCode(input?.itemCode))throw bad('Code objet invalide');
 const {rows}=await db.query('SELECT code,kind,resolution_code FROM public.items WHERE code=$1',[input.itemCode]);
 if(!rows.length)throw bad('Objet inconnu');
 const item=rows[0],state=snapshot(validateState(input.state));
 if(input.action==='consume'){
  if(item.kind!=='consumable')throw bad('Objet non consommable');
  if(!int(input.stock)||input.stock<=0)throw bad('Stock insuffisant');
  const resolution=await getResolution(db,item.resolution_code);
  const p=await simulateResolution(db,{...resolution,state,forcedCode:input.forcedCode??null});
  return {...p,stockBefore:input.stock,stockAfter:input.stock-1};
 }
 if(item.kind!=='equipment'||!['equip','unequip'].includes(input.action))throw bad('Action incompatible');
 const instance=validateInstance(input.instance,item);
 const before=equipmentSnapshot(state,instance);
 let next={...instance},outcome=null,reason='unchanged';
 if(input.action==='unequip'){
  if(instance.equipped){next.equipped=false;reason='unequipped';}
 }else if(!instance.equipped){
  if(instance.initial_outcome_code===null){
   const plan=await getResolution(db,item.resolution_code);
   outcome=drawResolution(plan,input.forcedCode??null,random);
   const ids=outcome.effects??[];
   const {rows:effects}=ids.length?await db.query('SELECT code,type,target,value,duration_matches FROM public.effects WHERE code=ANY($1::text[])',[ids]):{rows:[]};
   if(effects.length!==ids.length||effects.some(e=>e.type!=='strength_delta'||e.target!=='character'||e.duration_matches!==null||!int(e.value)))throw bad('Équipement du spike : modificateurs de force sans durée uniquement');
   const delta=effects.reduce((n,e)=>n+e.value,0);
   if(!int(delta))throw bad('Modificateur hors limites');
   next.initial_outcome_code=outcome.code;next.applied_delta=delta;
   reason='identified';
  }else reason='reequipped';
  next.equipped=true;
 }
 return {before,after:equipmentSnapshot(state,next),instance:next,outcome,reason,trace:[{code:next.initial_outcome_code,reason,delta:equipmentSnapshot(state,next).effective_strength-before.effective_strength}]};
}
