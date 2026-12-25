import {transaction} from '../persistence/postgres.mjs';
import {lockPendingEvent} from '../events/pending-event.mjs';
import {readTravelClub} from '../club/travel-read.mjs';
import {selectOffers} from './offers.mjs';
import {readPlaceEventCandidates,loadPlaceEventConfiguration} from '../events/place-config.mjs';
import {selectPlaceEvents} from '../events/place-selection.mjs';
import {resolvePlaceTreasuryEvent} from '../events/place-resolution.mjs';
import {loadLocalization,translate} from '../../src/data-studio/services/localization.mjs';
const fail=(message,status=409)=>Object.assign(Error(message),{status});
export async function readShopOffers(db,accountId,placeId){
 const {rows:[pending]}=await db.query('SELECT bb_game.lock_pending_travel($1::uuid) AS value',[accountId]);
 if(pending?.value)throw fail('Voyage en cours');
 const club=await readTravelClub(db,accountId);
 const {rows:[place]}=await db.query("SELECT id,destination_id,place_type_code,template_code,name_key,description_key,illustration_file,parameters FROM public.places WHERE id=$1 AND destination_id=$2 AND place_type_code='shop'",[placeId,club.current_destination_id]);
 if(!place)throw fail('Commerce inaccessible',404);
 const {rows:[template]}=place.template_code?await db.query('SELECT code,parameters FROM public.place_templates WHERE code=$1',[place.template_code]):{rows:[]};
 const {rows}=await db.query('SELECT pi.place_id,pi.template_code,pi.item_code,pi.selection_weight,pi.price_modifier,i.name_key,i.description_key,i.kind,i.price,i.icon_file,i.illustration_file FROM public.place_items pi JOIN public.items i ON i.code=pi.item_code WHERE pi.place_id=$1 OR pi.template_code=$2',[place.id,place.template_code]);
 const catalogue=selectOffers({place,template,templateItems:rows.filter(r=>r.place_id===null),placeItems:rows.filter(r=>r.place_id===place.id)});
 return {place,club,...catalogue};
}
export async function readShopCatalogue(pool,accountId,placeId){
 return transaction(pool,async db=>{
 const {place,club,offers,refreshAt}=await readShopOffers(db,accountId,placeId);
 const bundle=await loadLocalization();
 const label=key=>key?translate(bundle,'fr',key).text:null;
 return {id:place.id,name:label(place.name_key),description:label(place.description_key),illustration:place.illustration_file,treasury:club.treasury,refreshAt,offers:offers.map(o=>({itemCode:o.item_code,name:label(o.name_key),description:label(o.description_key),kind:o.kind,price:o.price,icon:o.icon_file,illustration:o.illustration_file}))};
 });
}
export async function resolveShopOffer(db,{accountId,context,sourceId,itemCode,quantity}){
 if(context!=='shop')return null;
 if(await lockPendingEvent(db,accountId))throw fail('Terminez votre événement en cours avant tout achat');
 const {offers,place}=await readShopOffers(db,accountId,sourceId);
 const offer=offers.find(o=>o.item_code===itemCode);
 if(!offer||(offer.kind==='equipment'&&quantity!==1))return null;
 const candidates=await readPlaceEventCandidates(db,{placeId:place.id,templateCode:place.template_code,context:'purchase'});
 const merged=new Map([...candidates.templateEvents,...candidates.placeEvents].map(e=>[e.event_code,e]));
 for(const e of merged.values()){
  if(e.condition_code||Number(e.cooldown_days)!==0||e.presentation_mode==='immersive')throw fail('Événement commercial non encore pris en charge');
 }
 const selected=selectPlaceEvents({placeEvents:[...merged.values()].map(e=>({...e,eligible:true})),context:'purchase'});
 return {itemCode,unitPrice:offer.price,available:true,afterPurchase:async(client,result)=>{
  result.events=[];
  for(const event of selected){
   const config=await loadPlaceEventConfiguration(client,event);
   const resolved=await resolvePlaceTreasuryEvent(client,{config,treasury:Number(result.treasury)});
   const {rows:[row]}=await client.query('SELECT bb_game.settle_commerce_event_treasury($1::uuid,$2::integer) AS treasury',[accountId,resolved.treasuryDelta]);
   result.treasury=Number(row.treasury);
   result.events.push(resolved);
  }
 }};
}
