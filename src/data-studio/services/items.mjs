import {getResolution,drawResolution} from './resolutions.mjs';
import {simulateResolution,validateState,snapshot,applyEffects,readEffects} from './simulation.mjs';
const bad=m=>Object.assign(Error(m),{status:400});
const validCode=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
export async function previewItem(db,input,random=Math.random){
 if(!validCode(input?.itemCode))throw bad('Code objet invalide');
 const {rows}=await db.query('SELECT code,kind,resolution_code FROM public.items WHERE code=$1',[input.itemCode]);
 if(!rows.length)throw bad('Objet inconnu');
 const item=rows[0],state=validateState(input.state);
 if(input.action==='consume'){
  if(item.kind!=='consumable'||!Number.isSafeInteger(input.stock)||input.stock<=0)throw bad('Stock insuffisant ou objet incompatible');
  const resolution=await getResolution(db,item.resolution_code);
  const p=await simulateResolution(db,{...resolution,state,forcedCode:input.forcedCode??null,conditionResults:input.conditionResults??{}});
  return {...p,stockBefore:input.stock,stockAfter:input.stock-1};
 }
 if(item.kind!=='equipment'||!['equip','unequip'].includes(input.action))throw bad('Action incompatible');
 const i=input.instance;
 if(!i||!validCode(i.code)||i.item_code!==item.code||i.resolution_code!==item.resolution_code||typeof i.equipped!=='boolean'||(i.initial_outcome_code!==null&&!validCode(i.initial_outcome_code))||i.equipped&&i.initial_outcome_code===null)throw bad('Exemplaire fictif invalide');
 const before=snapshot(state),next={...i};let outcome=null,reason='unchanged',trace=[];
 if(input.action==='unequip'&&i.equipped){
  state.active=state.active.filter(a=>a.source!==i.code||a.modality!=='equipment');next.equipped=false;reason='unequipped';
 }else if(input.action==='equip'&&!i.equipped){
  const plan=await getResolution(db,item.resolution_code);
  outcome=drawResolution(plan,i.initial_outcome_code??input.forcedCode??null,random);
  const ids=outcome.effects??[],map=await readEffects(db,ids),effects=ids.map(id=>map.get(id));
  if(effects.some(e=>e.modality!=='equipment'))throw bad('Équipement fictif : effets liés à l’équipement uniquement');
  const p=applyEffects(state,effects,{source:i.code});next.initial_outcome_code=outcome.code;next.equipped=true;reason=i.initial_outcome_code===null?'identified':'reequipped';trace=p.trace;
  return {before,after:p.after,instance:next,outcome,reason,trace};
 }
 return {before,after:snapshot(state),instance:next,outcome,reason,trace};
}
