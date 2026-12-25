import {readTravelClub} from '../club/travel-read.mjs';
import {selectOffers} from './offers.mjs';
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
export async function readShopCatalogue(db,accountId,placeId){
 const {place,club,offers,refreshAt}=await readShopOffers(db,accountId,placeId);
 const bundle=await loadLocalization();
 const label=key=>key?translate(bundle,'fr',key).text:null;
 return {id:place.id,name:label(place.name_key),description:label(place.description_key),illustration:place.illustration_file,treasury:club.treasury,refreshAt,offers:offers.map(o=>({itemCode:o.item_code,name:label(o.name_key),description:label(o.description_key),kind:o.kind,price:o.price,icon:o.icon_file,illustration:o.illustration_file}))};
}
export async function resolveShopOffer(db,{accountId,context,sourceId,itemCode,quantity}){
 if(context!=='shop')return null;
 const {offers,place}=await readShopOffers(db,accountId,sourceId);
 const {rows:[events]}=await db.query("SELECT EXISTS(SELECT 1 FROM public.place_events WHERE (place_id=$1 OR template_code=$2) AND context_code='purchase') AS configured",[place.id,place.template_code]);
 if(events.configured)throw fail('Événements commerciaux non encore pris en charge');
 const offer=offers.find(o=>o.item_code===itemCode);
 if(!offer||(offer.kind==='equipment'&&quantity!==1))return null;
 return {itemCode,unitPrice:offer.price,available:true};
}
