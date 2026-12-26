import {beginPendingEvent,lockPendingEvent} from '../events/pending-event.mjs';
import {tavernChoiceView} from './tavern-pending.mjs';
import {evaluateCondition} from '../../src/data-studio/services/events.mjs';
import {initialState,snapshot,validateState} from '../../src/data-studio/services/simulation.mjs';
import {resolveEventIllustration} from '../../src/events/illustrations.mjs';
import {createHash} from 'node:crypto';
import {transaction} from '../persistence/postgres.mjs';
import {readPlaceEventCandidates,loadPlaceEventConfiguration} from '../events/place-config.mjs';
import {selectPlaceEvents} from '../events/place-selection.mjs';
import {resolvePlaceTreasuryEvent} from '../events/place-resolution.mjs';
import {readTravelClub} from '../club/travel-read.mjs';
import {loadLocalization,translate} from '../../src/data-studio/services/localization.mjs';
async function readTavernConfig(db,accountId,placeId){
 const {rows:[pending]}=await db.query('SELECT bb_game.lock_pending_travel($1::uuid) AS value',[accountId]);
 if(pending?.value)throw Object.assign(Error('Voyage en cours'),{status:409});
 const club=await readTravelClub(db,accountId);
 const {rows:[place]}=await db.query("SELECT id,name_key,illustration_file,parameters,template_code FROM public.places WHERE id=$1 AND destination_id=$2 AND place_type_code='tavern'",[placeId,club.current_destination_id]);
 if(!place)throw Object.assign(Error('Taverne inaccessible'),{status:404});
 const {rows:[template]}=place.template_code?await db.query('SELECT parameters FROM public.place_templates WHERE code=$1',[place.template_code]):{rows:[]};
 const params={...template?.parameters,...place.parameters};
 return {club,place,params};
}
// A quoted service must have one guaranteed event. Other configurations fail closed.
async function readService(db,place,action){
 const candidates=await readPlaceEventCandidates(db,{placeId:place.id,templateCode:place.template_code,context:action});
 const merged=new Map([...candidates.templateEvents,...candidates.placeEvents].map(e=>[e.event_code,e]));
 const events=[...merged.values()];
 if(events.length!==1)return null;
 const event=events[0];
 if(event.trigger_type!=='consume'||!(event.selection_mode==='always'||event.selection_mode==='weighted'&&Number.isSafeInteger(event.selection_weight)&&event.selection_weight>0||event.selection_mode==='independent'&&Number(event.probability_override??event.probability)===100))return null;
 const config=await loadPlaceEventConfiguration(db,event);
 const financial=config.startEffects.filter(e=>e?.target==='team'&&e.metric==='treasury');
 if(!financial.length||financial.some(e=>e.type!=='stat_delta'||e.modality!=='instant'||!Number.isSafeInteger(e.value)||e.value>0))return null;
 const price=-financial.reduce((sum,e)=>sum+e.value,0);
 return Number.isSafeInteger(price)?{price,event,config}:null;
}
export async function readTavern(pool,accountId,placeId){
 return transaction(pool,async db=>{
 const {club,place,params}=await readTavernConfig(db,accountId,placeId);
 const bundle=await loadLocalization();
 const actions=[];
 for(const code of ['eat','drink']){
  const service=await readService(db,place,code);
  actions.push({code,price:service?.price??null});
 }
 return {name:translate(bundle,'fr',place.name_key).text,illustration:place.illustration_file,treasury:club.treasury,actions,enabled:actions.some(a=>a.price!==null)};
 });
}

const fail=(message,status=409)=>Object.assign(Error(message),{status});
export function createTavernCommand(pool,{interactive=false}={}){
 return async ({accountId,commandId,placeId,action,expectedPrice})=>{
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(commandId??'')||!['eat','drink'].includes(action)||typeof placeId!=='string'||!placeId.length||placeId.length>200||!Number.isSafeInteger(expectedPrice)||expectedPrice<0)throw fail('Commande invalide',400);
  const hash=createHash('sha256').update(JSON.stringify(['tavern',placeId,action,expectedPrice])).digest('hex');
  return transaction(pool,async db=>{
   const {rows:[prior]}=await db.query('SELECT bb_game.read_command_receipt($1::uuid,$2::uuid) AS receipt',[accountId,commandId]);
   if(prior?.receipt){if(prior.receipt.request_hash!==hash)throw fail('Commande déjà utilisée');return prior.receipt.result;}
   if(await lockPendingEvent(db,accountId))throw fail('Un événement est déjà en cours');
   const {club,place,params}=await readTavernConfig(db,accountId,placeId);
   const service=await readService(db,place,action);
   if(!service)throw fail('Prestation non configurée');
   const price=service.price;
   if(!Number.isSafeInteger(price)||price<0||price!==expectedPrice)throw fail('Le prix a changé');
   const balance=Number(club.treasury);
   if(!Number.isSafeInteger(balance)||balance<price)throw fail('Trésorerie insuffisante');
   const {rows}=await db.query("SELECT id,fatigue,morale FROM public.players WHERE club_id=$1 AND status='active' ORDER BY id",[club.id]);
   if(!rows.length)throw fail('Aucun joueur actif');
   let roster=rows,treasury=balance;
   const merged=new Map([[service.event.event_code,service.event]]);
   const cooldownCodes=[...merged.values()].filter(e=>Number(e.cooldown_days)>0).map(e=>e.event_code);
   const {rows:[history]}=cooldownCodes.length?await db.query('SELECT bb_game.last_place_event_occurrences($1::uuid,$2::text[]) AS occurrences',[accountId,cooldownCodes]):{rows:[{occurrences:{}}]};
   const now=Date.now();
   const eligible=[];
   const state=snapshot(validateState({...initialState(),treasury,roster}));
   for(const e of merged.values()){
    const days=Number(e.cooldown_days);
    if(!Number.isFinite(days)||days<0)throw fail('Délai événementiel invalide');
    const last=history.occurrences[e.event_code];
    let allowed=!last||now-Date.parse(last)>=days*86400000;
    if(e.condition_code){
     const {rows:[condition]}=await db.query('SELECT target,metric,operator,value,archived FROM public.conditions WHERE code=$1',[e.condition_code]);
     if(!condition||condition.target!=='team'||condition.metric!=='treasury'||condition.archived)throw fail('Condition de taverne non prise en charge');
     allowed=allowed&&evaluateCondition(condition,{},state);
    }
    eligible.push({...e,eligible:allowed});
   }
   const selected=selectPlaceEvents({placeEvents:eligible,context:action});
   if(!selected.length)throw fail('Aucun événement de prestation configuré');
   const events=[];
   const bundle=await loadLocalization();
   const label=key=>key?translate(bundle,'fr',key).text:null;
   for(const event of selected){
    const config=service.config;
    const resolved=await resolvePlaceTreasuryEvent(db,{config,treasury,roster,now,allowChoice:interactive&&selected.length===1});
    if(resolved.status==='pending_choice'){
     const view={action,price,...await tavernChoiceView(config,resolved.resolution,resolved.choices)};
     const pending=await beginPendingEvent(db,{accountId,origin:'tavern',configuration:config,resolution:resolved.resolution,context:{placeId,action,price,balance,originalRoster:rows,eventPriced:true},view});
     const result={action,price,eventId:pending.id,version:pending.version,completed:false,...view};
     await db.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,hash,JSON.stringify(result)]);
     return result;
    }
    const codes=[event.opening_illustration_code,event.closing_illustration_code,...Object.values(config.plans).flatMap(plan=>plan.outcomes.map(o=>o.illustration_code))].filter(Boolean);
    const {rows:images}=codes.length?await db.query('SELECT code,filename FROM public.event_illustrations WHERE code=ANY($1::text[])',[codes]):{rows:[]};
    const catalog=Object.fromEntries(images.map(i=>[i.code,i.filename]));
    const image=code=>code?resolveEventIllustration(code,catalog).src:null;
    treasury+=resolved.treasuryDelta;roster=resolved.roster;events.push({...resolved,presentationMode:event.presentation_mode,name:label(event.name_key),opening:label(event.opening_description_key),openingImage:image(event.opening_illustration_code),closing:label(event.closing_description_key),closingImage:image(event.closing_illustration_code),outcomes:(resolved.cascade??[]).map(entry=>{const outcome=config.plans[entry.resolution_code]?.outcomes.find(o=>o.code===entry.outcome_code);return {name:label(outcome?.name_key),description:label(outcome?.description_key),image:image(outcome?.illustration_code)};})});
   }
   const morale=Object.fromEntries(roster.filter(p=>rows.find(r=>r.id===p.id).morale!==p.morale).map(p=>[p.id,p.morale]));
   const {rows:[settled]}=await db.query('SELECT bb_game.settle_tavern_service($1::uuid,$2,$3::integer,$4::integer,$5::jsonb) AS treasury',[accountId,placeId,0,treasury-balance,JSON.stringify(morale)]);
   const result={action,price,treasury:settled.treasury,events};
   await db.query('SELECT bb_game.record_command_receipt($1::uuid,$2::uuid,$3,$4::jsonb)',[accountId,commandId,hash,JSON.stringify(result)]);
   return result;
  });
 };
}
