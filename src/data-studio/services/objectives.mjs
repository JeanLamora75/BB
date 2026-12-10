import {validateRecord,saveRecord} from './references.mjs';
import {applyEffects,validateState,snapshot,effectColumns} from './simulation.mjs';
const bad=m=>Object.assign(Error(m),{status:400});
const conflict=m=>Object.assign(Error(m),{status:409});
const code=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
const int=n=>Number.isInteger(n)&&n>=0&&n<=2147483647;
export function validateObjective(input){
 const objective=validateRecord('objectives',input?.objective);
 if(!Array.isArray(input.rewards)||input.rewards.length>100)throw bad('100 récompenses maximum');
 const seen=new Set(),orders=new Map();
 const rewards=input.rewards.map(r=>{
  if(!r||!int(r.threshold)||!code(r.effect_code))throw bad('Palier ou effet invalide');
  const key=r.threshold+':'+r.effect_code;
  if(seen.has(key))throw bad('Effet dupliqué dans un palier');
  seen.add(key);const sort_order=orders.get(r.threshold)??0;orders.set(r.threshold,sort_order+1);
  return {threshold:r.threshold,effect_code:r.effect_code,sort_order};
 }).sort((a,b)=>a.threshold-b.threshold||a.sort_order-b.sort_order);
 return {objective,rewards};
}
async function resolveEffects(db,rewards){
 const ids=[...new Set(rewards.map(r=>r.effect_code))];
 const {rows}=ids.length?await db.query('SELECT '+effectColumns+' FROM public.effects WHERE code=ANY($1::text[]) AND NOT archived',[ids]):{rows:[]};
 if(rows.length!==ids.length)throw bad('Effet de récompense inconnu');
 return new Map(rows.map(e=>[e.code,e]));
}
export async function getObjective(db,id){
 if(!code(id))throw bad('Code invalide');
 const {rows}=await db.query('SELECT code,sponsor_code,name_key,target,metric,period,period_matches,reward_policy FROM public.objectives WHERE code=$1',[id]);
 if(!rows.length)throw Object.assign(Error('Objectif introuvable'),{status:404});
 const rewards=await db.query('SELECT threshold,effect_code,sort_order FROM public.objective_rewards WHERE objective_code=$1 ORDER BY threshold,sort_order',[id]);
 return {objective:rows[0],rewards:rewards.rows};
}
export async function storeObjective(db,input,id=null,confirmed=false){
 const p=validateObjective(input);
 if(id!==null&&p.objective.code!==id)throw bad('Code non modifiable');
 return db.transaction(async client=>{
  await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
  if(id!==null){
   const lock=await client.query('SELECT code FROM public.objectives WHERE code=$1 FOR UPDATE',[id]);
   if(!lock.rowCount)throw Object.assign(Error('Objectif introuvable'),{status:404});
   if(!confirmed)throw conflict('Confirmez la modification des paliers');
  }
  await resolveEffects(client,p.rewards);
  await saveRecord(client,'objectives',p.objective,id??undefined);
  await client.query('DELETE FROM public.objective_rewards WHERE objective_code=$1',[p.objective.code]);
  for(const row of p.rewards)await client.query('INSERT INTO public.objective_rewards(objective_code,threshold,effect_code,sort_order) VALUES($1,$2,$3,$4)',[p.objective.code,row.threshold,row.effect_code,row.sort_order]);
  return getObjective(client,p.objective.code);
 });
}
export function selectRewards(plan,progress){
 if(!int(progress))throw bad('Progression invalide');
 const reached=plan.rewards.filter(r=>r.threshold<=progress);
 if(plan.objective.reward_policy==='all_tiers'||!reached.length)return reached;
 const highest=Math.max(...reached.map(r=>r.threshold));return reached.filter(r=>r.threshold===highest);
}
export function objectiveProgress(objective,facts,matchCode,periodMatchCodes=[]){
 if(!Array.isArray(facts)||facts.length>1000||!code(matchCode))throw bad('Contexte fictif invalide');
 const seen=new Map();let progress=0;
 if(objective.period==='matches'&&(!Array.isArray(periodMatchCodes)||periodMatchCodes.length!==objective.period_matches||new Set(periodMatchCodes).size!==periodMatchCodes.length||!periodMatchCodes.every(code)||!periodMatchCodes.includes(matchCode)))throw bad('Période fictive incomplète');
 for(const f of facts){
  if(!f||!code(f.key)||!code(f.match_code)||typeof f.metric!=='string'||!int(f.amount)||f.amount===0||typeof f.homologated!=='boolean')throw bad('Fait fictif invalide');
  const key=f.match_code+':'+f.key;
  const signature=JSON.stringify([f.metric,f.amount,f.homologated]);
  if(seen.has(key)){if(seen.get(key)!==signature)throw bad('Fait dupliqué contradictoire');continue;}seen.set(key,signature);
  if(f.homologated&&f.metric===objective.metric&&(objective.period==='career'||(objective.period==='matches'?periodMatchCodes.includes(f.match_code):f.match_code===matchCode)))progress+=f.amount;
  if(!int(progress))throw bad('Progression hors limites');
 }
 return progress;
}
export async function previewObjective(db,input){
 const plan=validateObjective(input);
 const effects=await resolveEffects(db,plan.rewards);
 const state=snapshot(validateState(input.state));
 if(typeof input.accepted!=='boolean'||typeof input.validated!=='boolean'||typeof input.settled!=='boolean')throw bad('Statut fictif invalide');
 const progress=objectiveProgress(plan.objective,input.facts,input.matchCode,input.periodMatchCodes??[]);
 const rewards=selectRewards(plan,progress);
 const result={progress,rewards,settled:input.settled,before:state,after:state,trace:[],reason:'preview'};
 if(input.settled)return {...result,reason:'already_settled'};
 if(!input.accepted)return {...result,reason:'not_accepted'};
 if(!input.validated)return result;
 return {...result,...applyEffects(state,rewards.map(r=>effects.get(r.effect_code)),{conditionResults:input.conditionResults??{}}),settled:true,reason:'settled'};
}
