import {createHash} from 'node:crypto';

const fail=message=>Object.assign(Error(message),{status:409});
const integer=(n,min)=>Number.isSafeInteger(n)&&n>=min&&n<=2147483647;
function unit(seed){
 return (createHash('sha256').update(seed).digest().readUIntBE(0,6)+1)/(2**48+1);
}
// Pure selection: all clubs see the same catalogue for a place and refresh period.
// Explicit place associations override matching template associations.
export function selectOffers({place,template=null,templateItems=[],placeItems=[],now=Date.now()}){
 if(!place?.id||!Number.isFinite(now))throw fail('Commerce invalide');
 const params={...template?.parameters,...place.parameters};
 const size=params.stock_size;
 const minutes=params.refresh_days!=null?params.refresh_days*1440:params.refresh_minutes;
 const modifier=params.price_modifier;
 if(!integer(size,0)||!integer(minutes,1)||!Number.isFinite(modifier)||modifier< -100)throw fail('Configuration commerciale invalide');
 const period=Math.floor(now/(minutes*60000));
 const merged=new Map();
 for(const item of [...templateItems,...placeItems])merged.set(item.item_code,item);
 const ranked=[];
 for(const item of merged.values()){
  const weight=item.selection_weight,base=item.price,adjustment=Number(item.price_modifier);
  if(!integer(weight,1)||!integer(base,0)||!Number.isFinite(adjustment)||adjustment< -100)throw fail('Offre invalide');
  // Apply the shop modifier and the individual offer modifier successively.
  const price=Math.round(base*(1+modifier/100)*(1+adjustment/100));
  if(!integer(price,0))throw fail('Prix invalide');
  const rank=-Math.log(unit(JSON.stringify([place.id,period,item.item_code])))/weight;
  ranked.push({rank,offer:{...item,price}});
 }
 ranked.sort((a,b)=>a.rank-b.rank||a.offer.item_code.localeCompare(b.offer.item_code));
 return {offers:ranked.slice(0,size).map(r=>r.offer),refreshAt:(period+1)*minutes*60000};
}
