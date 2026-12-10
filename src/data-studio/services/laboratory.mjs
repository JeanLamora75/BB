import {randomUUID} from 'node:crypto';
import {seedDomainFixture} from '../../../scripts/data-studio/domain-fixture.mjs';
import {previewEvent} from './events.mjs';
import {previewItem} from './items.mjs';
import {getObjective,previewObjective} from './objectives.mjs';
import {validateState,snapshot,advanceMatch} from './simulation.mjs';
const bad=m=>Object.assign(Error(m),{status:400});
const valid=s=>typeof s==='string'&&/^lab_[a-f0-9]{32}$/.test(s);
const key=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s)&&!['constructor','prototype','__proto__'].includes(s);
const one=async(c,s,v)=>(await c.query(s,v)).rows[0];
export async function assertTest(c){
 const x=await one(c,"SELECT current_user AS role,current_database() AS database,has_database_privilege(current_user,'bb','CONNECT') AS foreign_access",[]);
 if(x?.role!=='bb_test'||x.database!=='bb_test'||x.foreign_access!==false)throw bad('Laboratoire réservé à bb_test');
}
function view(p,d,reason=null,trace=[]){
 const s=snapshot(validateState(d.state));
 return {prefix:p,state:s,strength:s.effective.st,stock:s.inventory[p+'_potion']??0,talisman:{equipped:d.instance.equipped,outcome:d.instance.initial_outcome_code,bonus:s.active.filter(a=>a.source===d.instance.code&&a.metric==='st').reduce((n,a)=>n+a.delta,0)},notifications:d.notifications,matches:Object.entries(d.matches).map(([number,m])=>({number:Number(number),validated:m.validated})),contracts:Object.entries(d.matches).filter(([,m])=>m.accepted).map(([number,m])=>({match_code:number,progress:m.progress,settled:m.settled,reward_paid:m.reward_paid})),reason,trace};
}
export async function laboratory(db,input){
 return db.transaction(async c=>{
  await assertTest(c);
  if(input?.action==='create'){const p='lab_'+randomUUID().replaceAll('-','');return view(p,await seedDomainFixture(c,p));}
  const p=input?.prefix;if(!valid(p))throw bad('Session inconnue');
  const row=await one(c,'SELECT id,domain_state FROM public.sim_teams WHERE code=$1 FOR UPDATE',[p+'_team']);
  if(!row?.domain_state)throw bad('Ancienne session conservée : créer une nouvelle session sans HP.');
  const d=row.domain_state,action=input.action,face=input.face??null;
  if(face!==null&&(!Number.isInteger(face)||face<1||face>6))throw bad('Face invalide');
  if(action==='view')return view(p,d);
  let reason=null,trace=[];
  if(action==='event'){
   if(typeof input.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||typeof input.force!=='boolean')throw bad('Date ou forçage invalide');
   if(Object.hasOwn(d.attempts,input.date))return view(p,d,'already_evaluated');
   const event=await one(c,'SELECT code,trigger_code,condition_code,resolution_code,probability::float8*100 AS probability,cooldown_days,name_key FROM public.events WHERE code=$1',[p+'_event']);
   const last=Object.keys(d.attempts).filter(k=>d.attempts[k]).sort().at(-1)??null;
   const result=await previewEvent(c,{event,state:d.state,context:{trigger:'daily',date:input.date,lastOccurrence:last,active:true,tavern_accessible:true,in_match:false,available:!d.state.injuries.some(k=>k!=='badly_hurt')},forceOccurrence:input.force,forcedCode:face===null?null:p+'_brawl_'+face});
   reason=result.reason;trace=result.trace;if(result.occurred){d.state=result.after;d.attempts[input.date]=true;d.notifications.push({message_key:event.name_key,date:input.date,read_at:null});}else if(reason==='probability')d.attempts[input.date]=false;
  }else if(action==='login'){for(const n of d.notifications)n.read_at??=new Date().toISOString();}
  else if(action==='consume'){
   if(typeof input.requestId!=='string'||!/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(input.requestId))throw bad('Identifiant de consommation requis');
   const id=input.requestId.replaceAll('-','');if(Object.hasOwn(d.receipts,id)){if(d.receipts[id].face!==face)throw bad('Rejeu contradictoire');return view(p,d,'already_consumed');}
   const result=await previewItem(c,{itemCode:p+'_potion',action,state:d.state,stock:d.state.inventory[p+'_potion']??0,forcedCode:face===null?null:p+'_potion_'+face});
   d.state=result.after;d.state.inventory[p+'_potion']=result.stockAfter;d.receipts[id]={face,outcome:result.outcome.code};trace=result.trace;
  }else if(action==='equip'||action==='unequip'){
   const result=await previewItem(c,{itemCode:p+'_talisman',action,state:d.state,instance:d.instance,forcedCode:face===null?null:p+'_talisman_'+face});
   d.state=result.after;d.instance=result.instance;reason=result.reason;trace=result.trace;
  }else if(['accept','fact','validate'].includes(action)){
   const n=input.match;if(!Number.isInteger(n)||n<1||n>100)throw bad('Match invalide');
   let m=d.matches[n];if(!m){if(action!=='validate'||!d.matches[n-1]?.validated)throw bad('Match précédent non validé');m=d.matches[n]={validated:false,accepted:false,facts:{},progress:0,reward_paid:0,settled:false};}
   if(action==='accept'){if(n!==1||m.validated)throw bad('Acceptation avant premier match');m.accepted=true;}
   else if(action==='fact'){
    if(m.validated||!m.accepted||!key(input.factKey)||typeof input.homologated!=='boolean')throw bad('Fait non admissible');
    if(Object.hasOwn(m.facts,input.factKey)&&m.facts[input.factKey]!==input.homologated)throw bad('Fait contradictoire');
    m.facts[input.factKey]=input.homologated;m.progress=Object.values(m.facts).filter(Boolean).length;
   }else if(!m.validated){
    if(m.accepted&&!m.settled){
     const plan=await getObjective(c,p+'_objective'),matchCode='match_'+n;
     const result=await previewObjective(c,{...plan,state:d.state,facts:Object.entries(m.facts).map(([key,homologated])=>({key,homologated,metric:'touchdowns',amount:1,match_code:matchCode})),matchCode,accepted:true,validated:true,settled:false});
     d.state=result.after;m.progress=result.progress;m.reward_paid=result.after.treasury-result.before.treasury;m.settled=true;trace=result.trace;
    }
    const tick=advanceMatch(d.state);d.state=tick.after;trace.push(...tick.trace);m.validated=true;
   }
  }else throw bad('Action inconnue');
  d.state=validateState(d.state);
  await c.query('UPDATE public.sim_teams SET treasury=$2,domain_state=$3::jsonb WHERE id=$1',[row.id,d.state.treasury,JSON.stringify(d)]);
  return view(p,d,reason,trace);
 });
}
