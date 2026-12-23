import {savePlace,getPlace} from './places.mjs';
import {normalizePlace} from './places-core.mjs';
import {normalizeName} from './world-population-names.mjs';
import {loadLocalization} from './localization.mjs';
import {serializeTranslationWrite,persistTranslationChanges} from './translation-manager.mjs';
import {isDeepStrictEqual} from 'node:util';
const conflict=message=>{throw Object.assign(Error(message),{status:409});};
const ordered=(rows,key)=>[...rows].sort((a,b)=>key(a).localeCompare(key(b)));
export function matchesPlaceProposal(existing,proposal){
 const {record,items,events}=normalizePlace('places',proposal);
 return Object.entries(record).every(([k,v])=>isDeepStrictEqual(existing[k],v))&&isDeepStrictEqual(ordered(existing.items,i=>i.item_code),ordered(items,i=>i.item_code))&&isDeepStrictEqual(ordered(existing.events,e=>e.context_code+':'+e.event_code),ordered(events,e=>e.context_code+':'+e.event_code));
}
// Catalog entries are staged before SQL commit. A failed SQL commit may leave
// unreferenced keys, never a committed place with missing English text.
// Retry reuses identical keys; no existing translation is overwritten.
export async function commitPopulationPlace(db,proposal,{localizationOptions={}}={}){
 if(proposal.excluded||!/^pop_[a-f0-9]{32}$/.test(proposal.id)||!normalizeName(proposal.name??'')||typeof proposal.description!=='string'||!proposal.description.trim())conflict('Proposition invalide');
 const {record}=normalizePlace('places',proposal);
 return serializeTranslationWrite(()=>db.transaction(async c=>{
  await c.query('SELECT pg_advisory_xact_lock(55433,403)');
  await c.query('SELECT pg_advisory_xact_lock(55433,402)');
  const bundle=await loadLocalization(localizationOptions),en=bundle.catalogs.get('en');
  const changes=[{language:'en',key:record.name_key,value:proposal.name},{language:'en',key:record.description_key,value:proposal.description}];
  const exists=await c.query('SELECT id FROM public.places WHERE id=$1',[record.id]);
  if(exists.rows.length){
   const existing=await getPlace(c,'places',record.id);
   if(!matchesPlaceProposal(existing,proposal)||changes.some(x=>en.get(x.key)!==x.value))conflict('Identifiant déjà utilisé avec un contenu différent');
   return {id:record.id,replayed:true};
  }
  const [places,clubs]=await Promise.all([c.query('SELECT name_key FROM public.places'),c.query("SELECT name FROM bb_game.clubs UNION SELECT identity->>'name' FROM bb_game.club_initializations WHERE identity->>'name' IS NOT NULL")]);
  const key=normalizeName(proposal.name);
  if(places.rows.some(r=>typeof en.get(r.name_key)!=='string'))conflict('Noms anglais existants non résolus');
  if(places.rows.some(r=>normalizeName(en.get(r.name_key))===key)||clubs.rows.some(r=>normalizeName(r.name)===key))conflict('Nom déjà utilisé');
  for(const x of changes)if(en.has(x.key)&&en.get(x.key)!==x.value)conflict('Clé de traduction déjà utilisée');
  const pending=changes.filter(x=>!en.has(x.key));
  // Reuse the existing writer inside this transaction, without nesting BEGIN.
  await savePlace({transaction:fn=>fn(c)},'places',proposal);
  if(pending.length)await persistTranslationChanges(bundle,pending,localizationOptions);
  return {id:record.id,replayed:false};
 }));
}
