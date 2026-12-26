import {resumePlaceEvent} from '../events/place-resolution.mjs';
import {readTravelClub} from '../club/travel-read.mjs';
import {loadLocalization,translate} from '../../src/data-studio/services/localization.mjs';
const fail=message=>Object.assign(Error(message),{status:409});
export async function tavernChoiceView(config,resolution,choices){
 const bundle=await loadLocalization();
 const label=key=>key?translate(bundle,'fr',key).text:null;
 return {heading:label(config.event.name_key),choices:choices.map(c=>({code:c.code,label:label(c.name_key)??c.code,description:label(c.description_key),available:c.available===true,reason:c.reason??null})),treasury:resolution.state.treasury};
}
// Do not register this handler until competing club mutations are guarded.
export async function resumeTavernEvent(db,{accountId,state,choiceCode}){
 const {configuration:config,resolution,context}=state;
 const {placeId,action,price,balance,originalRoster}=context;
 const club=await readTravelClub(db,accountId);
 const {rows:[place]}=await db.query("SELECT id FROM public.places WHERE id=$1 AND destination_id=$2 AND place_type_code='tavern'",[placeId,club.current_destination_id]);
 const {rows}=await db.query("SELECT id,fatigue,morale FROM public.players WHERE club_id=$1 AND status='active' ORDER BY id",[club.id]);
 if(!place||Number(club.treasury)!==balance||JSON.stringify(rows.map(p=>[p.id,p.fatigue,p.morale]))!==JSON.stringify(originalRoster.map(p=>[p.id,p.fatigue,p.morale])))throw fail('Le club a changé depuis le début de la prestation');
 const resolved=await resumePlaceEvent(db,{config,resolution,choiceCode});
 if(resolved.status==='pending_choice')return {resolution:resolved.resolution,result:{action,price,...await tavernChoiceView(config,resolved.resolution,resolved.choices)}};
 const morale=Object.fromEntries(resolved.roster.filter(p=>rows.find(r=>r.id===p.id)?.morale!==p.morale).map(p=>[p.id,p.morale]));
 // Release the logical guard only inside the same locked transaction.
 await db.query('SELECT bb_game.save_pending_event($1::uuid,$2::uuid,$3::integer,NULL)',[accountId,state.id,state.version]);
 const {rows:[settled]}=await db.query('SELECT bb_game.settle_tavern_service($1::uuid,$2,$3::integer,$4::integer,$5::jsonb) AS treasury',[accountId,placeId,context.eventPriced===true?0:price,resolved.treasuryDelta,JSON.stringify(morale)]);
 return {cleared:true,result:{action,price,treasury:settled.treasury,events:[resolved]}};
}
