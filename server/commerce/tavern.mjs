import {readTravelClub} from '../club/travel-read.mjs';
import {loadLocalization,translate} from '../../src/data-studio/services/localization.mjs';
export async function readTavern(db,accountId,placeId){
 const club=await readTravelClub(db,accountId);
 const {rows:[place]}=await db.query("SELECT id,name_key,illustration_file,parameters,template_code FROM public.places WHERE id=$1 AND destination_id=$2 AND place_type_code='tavern'",[placeId,club.current_destination_id]);
 if(!place)throw Object.assign(Error('Taverne inaccessible'),{status:404});
 const {rows:[template]}=place.template_code?await db.query('SELECT parameters FROM public.place_templates WHERE code=$1',[place.template_code]):{rows:[]};
 const params={...template?.parameters,...place.parameters};
 const bundle=await loadLocalization();
 const price=key=>Number.isSafeInteger(params[key])&&params[key]>=0?params[key]:null;
 return {name:translate(bundle,'fr',place.name_key).text,illustration:place.illustration_file,treasury:club.treasury,actions:[{code:'eat',price:price('meal_price')},{code:'drink',price:price('drink_price')}],enabled:false};
}
