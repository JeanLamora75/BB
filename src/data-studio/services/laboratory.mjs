import {randomUUID} from 'node:crypto';
import {seedFixture} from '../../../scripts/data-studio/transaction-fixture.mjs';
import {previewEvent} from './events.mjs';
import {previewItem} from './items.mjs';
import {getObjective,previewObjective} from './objectives.mjs';
const bad=m=>Object.assign(Error(m),{status:400});
const valid=s=>typeof s==='string'&&/^lab_[a-f0-9]{32}$/.test(s);
const key=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
const one=async(c,s,v)=> (await c.query(s,v)).rows[0];
export async function assertTest(c){
 const x=await one(c,"SELECT current_user AS role,current_database() AS database,has_database_privilege(current_user,'bb','CONNECT') AS foreign_access",[]);
 if(x?.role!=='bb_test'||x.database!=='bb_test'||x.foreign_access!==false)throw bad('Laboratoire réservé à bb_test');
}
async function context(c,p){
 if(!valid(p))throw bad('Session inconnue');
 const team=await one(c,'SELECT * FROM public.sim_teams WHERE code=$1 FOR UPDATE',[p+'_team']);
 if(!team)throw bad('Session inconnue');
 const char=await one(c,'SELECT * FROM public.sim_characters WHERE team_id=$1 AND code=$2',[team.id,p+'_character']);
 const item=await one(c,'SELECT * FROM public.sim_item_instances WHERE team_id=$1 AND item_code=$2',[team.id,p+'_talisman']);
 const inv=await one(c,'SELECT quantity,consumption_receipts FROM public.sim_inventory WHERE team_id=$1 AND item_code=$2',[team.id,p+'_potion']);
 const {rows:effects}=await c.query('SELECT * FROM public.active_effects WHERE character_id=$1 ORDER BY id',[char.id]);
 const state={health:char.health,base_strength:char.base_strength,reputation:char.reputation,treasury:team.treasury,active:effects.filter(e=>e.enabled&&e.remaining_matches>0&&e.item_instance_id===null).map(e=>({code:e.effect_code,delta:e.applied_value,remaining:e.remaining_matches}))};
 return {team,char,item,inv,effects,state};
}
async function view(c,p){
 const x=await context(c,p);
 const {rows:matches}=await c.query('SELECT code,validated FROM public.sim_matches WHERE team_id=$1 ORDER BY id',[x.team.id]);
 const {rows:notifications}=await c.query('SELECT o.occurrence_key,o.occurred_on::text AS date,o.outcome_code,n.message_key,n.read_at FROM public.sim_event_occurrences o JOIN public.sim_notifications n ON n.occurrence_id=o.id WHERE o.character_id=$1 ORDER BY o.id',[x.char.id]);
 const {rows:contracts}=await c.query('SELECT a.progress,a.settled,a.reward_paid,m.code AS match_code FROM public.active_objectives a JOIN public.sim_matches m ON m.id=a.match_id WHERE a.team_id=$1 ORDER BY a.id',[x.team.id]);
 const bonus=x.effects.filter(e=>e.enabled&&e.item_instance_id===x.item.id).reduce((n,e)=>n+e.applied_value,0);
 return {prefix:p,state:x.state,strength:x.state.base_strength+x.state.active.reduce((n,e)=>n+e.delta,0)+bonus,stock:x.inv.quantity,talisman:{equipped:x.item.equipped_character_id!==null,outcome:x.item.initial_outcome_code,bonus},matches,notifications,contracts};
}
async function persist(c,x,result,source,occurrence=null){
 await c.query('UPDATE public.sim_characters SET health=$2,base_strength=$3,reputation=$4 WHERE id=$1',[x.char.id,result.after.health,result.after.base_strength,result.after.reputation]);
 await c.query('UPDATE public.sim_teams SET treasury=$2 WHERE id=$1',[x.team.id,result.after.treasury]);
 for(const t of result.trace.filter(t=>t.temporary))await c.query('INSERT INTO public.active_effects(effect_code,character_id,occurrence_id,source_key,applied_value,remaining_matches) VALUES($1,$2,$3,$4,$5,$6)',[t.code,x.char.id,occurrence,source,t.delta,t.duration_matches]);
}
export async function laboratory(db,input){
 return db.transaction(async c=>{
  await assertTest(c);
  if(input?.action==='create'){
   const p='lab_'+randomUUID().replaceAll('-','');await seedFixture(c,p,{accept:false});return view(c,p);
  }
  const p=input?.prefix,x=await context(c,p),action=input.action;
  const face=input.face??null;
  if(face!==null&&(!Number.isInteger(face)||face<1||face>6))throw bad('Face invalide');
  if(action==='view')return view(c,p);
  if(action==='event'){
   if(typeof input.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||typeof input.force!=='boolean')throw bad('Date ou forçage invalide');
   const event=await one(c,'SELECT code,trigger_code,condition_code,resolution_code,probability::float8*100 AS probability,cooldown_days,name_key FROM public.events WHERE code=$1',[p+'_event']);
   const attempt=await one(c,'SELECT applied FROM public.sim_event_occurrences WHERE occurrence_key=$1',[p+'_event_'+input.date]);
   if(attempt)return {...await view(c,p),reason:'already_evaluated',trace:[]};
   const last=await one(c,'SELECT max(occurred_on)::text AS date FROM public.sim_event_occurrences WHERE character_id=$1 AND event_code=$2 AND applied=true',[x.char.id,event.code]);
   const result=await previewEvent(c,{event,state:x.state,context:{trigger:'daily',date:input.date,lastOccurrence:last.date,active:x.char.active,tavern_accessible:x.char.tavern_accessible,in_match:x.char.in_match,severely_injured:x.char.severely_injured},forceOccurrence:input.force,forcedCode:face===null?null:p+'_brawl_'+face});
   if(result.occurred){
    const occurrence=await one(c,'INSERT INTO public.sim_event_occurrences(event_code,character_id,occurrence_key,occurred_on,outcome_code,applied) VALUES($1,$2,$3,$4,$5,true) RETURNING id',[event.code,x.char.id,p+'_event_'+input.date,input.date,result.outcome.code]);
    await persist(c,x,result,p+'_event_'+input.date,occurrence.id);
    await c.query('INSERT INTO public.sim_notifications(occurrence_id,message_key) VALUES($1,$2)',[occurrence.id,event.name_key]);
   }else if(result.reason==='probability'){
    await c.query('INSERT INTO public.sim_event_occurrences(event_code,character_id,occurrence_key,occurred_on,applied) VALUES($1,$2,$3,$4,false)',[event.code,x.char.id,p+'_event_'+input.date,input.date]);
   }
   return {...await view(c,p),reason:result.reason,trace:result.trace};
  }
  if(action==='login'){
   await c.query('UPDATE public.sim_notifications n SET read_at=COALESCE(n.read_at,now()) FROM public.sim_event_occurrences o WHERE n.occurrence_id=o.id AND o.character_id=$1',[x.char.id]);
  }else if(action==='consume'){
   if(typeof input.requestId!=='string'||! /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(input.requestId))throw bad('Identifiant de consommation requis');
   const requestId=input.requestId.replaceAll('-','');
   const receipt=x.inv.consumption_receipts[requestId];
   if(receipt){if(receipt.face!==face)throw bad('Rejeu contradictoire');return {...await view(c,p),reason:'already_consumed'};}
   const result=await previewItem(c,{itemCode:p+'_potion',action,state:x.state,stock:x.inv.quantity,forcedCode:face===null?null:p+'_potion_'+face});
   await persist(c,x,result,p+'_consume_'+randomUUID().replaceAll('-',''));
   await c.query('UPDATE public.sim_inventory SET quantity=$3,consumption_receipts=consumption_receipts || jsonb_build_object($4::text,$5::jsonb) WHERE team_id=$1 AND item_code=$2',[x.team.id,p+'_potion',result.stockAfter,requestId,JSON.stringify({face,outcome:result.outcome.code})]);
  }else if(action==='equip'||action==='unequip'){
   const rows=x.effects.filter(e=>e.item_instance_id===x.item.id);
   const result=await previewItem(c,{itemCode:p+'_talisman',action,state:x.state,forcedCode:face===null?null:p+'_talisman_'+face,instance:{code:p+'_instance',item_code:x.item.item_code,resolution_code:x.item.resolution_code,initial_outcome_code:x.item.initial_outcome_code,applied_delta:x.item.initial_outcome_code===null?null:rows.reduce((n,e)=>n+e.applied_value,0),equipped:x.item.equipped_character_id!==null}});
   if(result.reason==='identified'){
    const {rows:defs}=await c.query('SELECT e.code,e.value FROM public.outcome_effects o JOIN public.effects e ON e.code=o.effect_code WHERE o.outcome_code=$1 ORDER BY o.sort_order',[result.instance.initial_outcome_code]);
    for(const e of defs)await c.query('INSERT INTO public.active_effects(effect_code,character_id,item_instance_id,source_key,applied_value,enabled) VALUES($1,$2,$3,$4,$5,true)',[e.code,x.char.id,x.item.id,p+'_equipment',e.value]);
   }
   await c.query('UPDATE public.sim_item_instances SET initial_outcome_code=$2,equipped_character_id=$3 WHERE id=$1',[x.item.id,result.instance.initial_outcome_code,result.instance.equipped?x.char.id:null]);
   await c.query('UPDATE public.active_effects SET enabled=$2 WHERE item_instance_id=$1',[x.item.id,result.instance.equipped]);
  }else if(['accept','fact','validate'].includes(action)){
   if(!Number.isInteger(input.match)||input.match<1||input.match>100)throw bad('Match invalide');
   const mcode=p+'_match'+(input.match===1?'':'_'+input.match);
   let match=await one(c,'SELECT * FROM public.sim_matches WHERE team_id=$1 AND code=$2',[x.team.id,mcode]);
   if(!match){
    if(action!=='validate'||input.match===1)throw bad('Match inconnu');
    const previous=await one(c,'SELECT validated FROM public.sim_matches WHERE team_id=$1 AND code=$2',[x.team.id,p+'_match'+(input.match===2?'':'_'+(input.match-1))]);
    if(!previous?.validated)throw bad('Match précédent non validé');
    match=await one(c,'INSERT INTO public.sim_matches(team_id,code) VALUES($1,$2) RETURNING *',[x.team.id,mcode]);
   }
   let contract=await one(c,'SELECT * FROM public.active_objectives WHERE team_id=$1 AND match_id=$2 AND objective_code=$3',[x.team.id,match.id,p+'_objective']);
   if(action==='accept'){
    if(match.validated||input.match!==1)throw bad('Acceptation avant premier match uniquement');
    await c.query('INSERT INTO public.active_objectives(objective_code,team_id,match_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[p+'_objective',x.team.id,match.id]);
   }else if(action==='fact'){
    if(match.validated||!contract||!key(input.factKey)||typeof input.homologated!=='boolean')throw bad('Fait non admissible');
    await c.query("INSERT INTO public.sim_match_facts(match_id,fact_key,metric,amount,homologated) VALUES($1,$2,'opponent_deaths',1,$3) ON CONFLICT DO NOTHING",[match.id,input.factKey,input.homologated]);
    const f=await one(c,'SELECT * FROM public.sim_match_facts WHERE match_id=$1 AND fact_key=$2',[match.id,input.factKey]);
    if(f.homologated!==input.homologated)throw bad('Fait contradictoire');
    if(f.homologated)await c.query('INSERT INTO public.sim_objective_contributions VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[contract.id,match.id,f.id]);
    await c.query('UPDATE public.active_objectives SET progress=(SELECT count(*) FROM public.sim_objective_contributions WHERE objective_instance_id=$1) WHERE id=$1',[contract.id]);
   }else if(!match.validated){
    if(contract&&!contract.settled){
     const plan=await getObjective(c,p+'_objective');
     const {rows:facts}=await c.query('SELECT f.fact_key AS key,f.metric,f.amount,f.homologated FROM public.sim_match_facts f WHERE f.match_id=$1',[match.id]);
     const result=await previewObjective(c,{...plan,state:x.state,facts:facts.map(f=>({...f,match_code:mcode})),matchCode:mcode,accepted:true,validated:true,settled:false});
     await persist(c,x,result,p+'_reward_'+input.match);
     await c.query('UPDATE public.active_objectives SET settled=true,progress=$2,reward_paid=$3 WHERE id=$1',[contract.id,result.progress,result.after.treasury-result.before.treasury]);
    }
    await c.query('UPDATE public.active_effects SET remaining_matches=remaining_matches-1,enabled=remaining_matches>1 WHERE character_id=$1 AND enabled AND remaining_matches>0',[x.char.id]);
    await c.query('UPDATE public.sim_matches SET validated=true WHERE id=$1',[match.id]);
   }
  }else throw bad('Action inconnue');
  return view(c,p);
 });
}
