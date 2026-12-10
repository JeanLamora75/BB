import {previewEffect} from './effects.mjs';
import {drawResolution,validateResolution} from './resolutions.mjs';
const bad=message=>Object.assign(Error(message),{status:400});
const bounded=n=>Number.isSafeInteger(n)&&Math.abs(n)<=2147483647;
export function validateState(input){
 if(!input||!['health','base_strength','reputation','treasury'].every(k=>bounded(input[k]))||input.health<0||input.health>100||input.treasury<0||!Array.isArray(input.active)||input.active.length>1000)throw bad('État fictif invalide');
 const active=input.active.map(x=>{
  if(!x||typeof x.code!=='string'||! /^[a-z][a-z0-9_]{0,79}$/.test(x.code)||!bounded(x.delta)||!Number.isInteger(x.remaining)||x.remaining<1||x.remaining>2147483647)throw bad('Durée ou modificateur fictif invalide');
  return {code:x.code,delta:x.delta,remaining:x.remaining};
 });
 const s={health:input.health,base_strength:input.base_strength,reputation:input.reputation,treasury:input.treasury,active};
 if(!bounded(strength(s)))throw bad('Force hors limites');
 return s;
}
export function strength(s){return s.base_strength+s.active.reduce((sum,x)=>sum+x.delta,0);}
export function snapshot(s){return {...s,active:s.active.map(x=>({...x})),strength:strength(s)};}
export function applyEffects(input,effects){
 const s=validateState(input),before=snapshot(s),trace=[];
 for(const effect of effects){
  const p=previewEffect(effect,{...s,strength:strength(s)});
  if(p.key==='strength'){
   if(p.temporary){if(s.active.length>=1000)throw bad('Trop de modificateurs actifs');s.active.push({code:effect.code,delta:p.delta,remaining:p.duration_matches});}
   else{s.base_strength+=p.delta;if(!bounded(s.base_strength))throw bad('Force de base hors limites');}
  }else s[p.key]=p.after;
  trace.push({code:effect.code,...p});
 }
 return {before,after:snapshot(s),trace};
}
export function advanceMatch(input){
 const s=validateState(input),before=snapshot(s),trace=[];
 const expired=s.active.filter(x=>x.remaining===1);
 s.active=s.active.map(x=>({...x,remaining:x.remaining-1})).filter(x=>x.remaining>0);
 if(!bounded(strength(s)))throw bad('Force hors limites après expiration');
 trace.push(...expired.map(x=>({code:x.code,expired:true,delta:-x.delta})));
 return {before,after:snapshot(s),trace};
}
export async function simulateResolution(db,input){
 const plan=validateResolution(input);
 const ids=[...new Set(plan.outcomes.flatMap(x=>x.effects??[]))];
 const {rows}=ids.length?await db.query('SELECT code,type,target,value,duration_matches FROM public.effects WHERE code=ANY($1::text[])',[ids]):{rows:[]};
 if(rows.length!==ids.length)throw bad('Un effet référencé est introuvable');
 const byCode=new Map(rows.map(x=>[x.code,x]));
 const outcome=drawResolution(plan,input.forcedCode??null);
 return {outcome,...applyEffects(input.state,(outcome.effects??[]).map(id=>byCode.get(id)))};
}
