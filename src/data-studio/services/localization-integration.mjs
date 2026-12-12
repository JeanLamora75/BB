import {loadLocalization,translate,placeholders} from './localization.mjs';
import {listTranslations} from './translation-manager.mjs';
const tables=['items','events','sponsors','objectives','regions','territories','destinations','place_types','place_templates','places','place_parameters'];
const safeKey=k=>typeof k==='string'&&k.length<=500&&k.split('.').every(p=>/^[a-z][a-z0-9_]{0,79}$/.test(p)&&!['constructor','prototype','__proto__'].includes(p));
export async function listBusinessTranslationKeys(db){
 const {rows}=await db.query("SELECT 'items' AS domain,code,name_key,'name_key' AS field FROM public.items UNION ALL SELECT 'events',code,name_key,'name_key' FROM public.events UNION ALL SELECT 'sponsors',code,name_key,'name_key' FROM public.sponsors UNION ALL SELECT 'sponsors',code,description_key,'description_key' FROM public.sponsors WHERE description_key IS NOT NULL UNION ALL SELECT 'sponsors',code,slogan_key,'slogan_key' FROM public.sponsors WHERE slogan_key IS NOT NULL UNION ALL SELECT 'objectives',code,name_key,'name_key' FROM public.objectives UNION ALL SELECT 'regions',id,name_key,'name_key' FROM public.regions UNION ALL SELECT 'regions',id,description_key,'description_key' FROM public.regions WHERE description_key IS NOT NULL UNION ALL SELECT 'territories',id,name_key,'name_key' FROM public.territories UNION ALL SELECT 'territories',id,description_key,'description_key' FROM public.territories WHERE description_key IS NOT NULL UNION ALL SELECT 'destinations',id,name_key,'name_key' FROM public.destinations UNION ALL SELECT 'destinations',id,description_key,'description_key' FROM public.destinations WHERE description_key IS NOT NULL  UNION ALL SELECT 'place_types',code,name_key,'name_key' FROM public.place_types UNION ALL SELECT 'place_types',code,description_key,'description_key' FROM public.place_types WHERE description_key IS NOT NULL UNION ALL SELECT 'place_templates',code,name_key,'name_key' FROM public.place_templates UNION ALL SELECT 'place_templates',code,description_key,'description_key' FROM public.place_templates WHERE description_key IS NOT NULL UNION ALL SELECT 'places',id,name_key,'name_key' FROM public.places UNION ALL SELECT 'places',id,description_key,'description_key' FROM public.places WHERE description_key IS NOT NULL  UNION ALL SELECT 'place_parameters',id,'place_parameters.shop_categories.'||(parameters->>'shop_category'),'shop_category' FROM public.places WHERE parameters->>'shop_category' IS NOT NULL UNION ALL SELECT 'place_parameters',code,'place_parameters.shop_categories.'||(parameters->>'shop_category'),'shop_category' FROM public.place_templates WHERE parameters->>'shop_category' IS NOT NULL ORDER BY 1,2,4");
 return rows.filter(r=>tables.includes(r.domain));
}
export function mergeBusinessKeys(report,refs){
 const rows=new Map(report.rows.map(r=>[r.key,{...r,references:[]}]));
 const invalid=[];
 for(const ref of refs){
  const key=ref.name_key;
  if(!safeKey(key)||!report.config.domains.includes(key.split('.')[0])||!key.includes('.')){invalid.push(ref);continue;}
  if(!rows.has(key))rows.set(key,{key,domain:key.split('.')[0],values:Object.fromEntries(report.config.languages.map(l=>[l.code,null])),references:[]});
  rows.get(key).references.push({domain:ref.domain,code:ref.code,field:ref.field??'name_key'});
 }
 const list=[...rows.values()].sort((a,b)=>a.key.localeCompare(b.key));
 return {...report,rows:list,invalidKeys:invalid,coverage:report.config.languages.map(l=>{const present=list.filter(r=>r.values[l.code]!==null).length;return {language:l.code,total:list.length,present,missing:list.length-present};})};
}
export async function businessLocalization(db,options={}){
 return mergeBusinessKeys(await listTranslations(options),await listBusinessTranslationKeys(db));
}
// Name fields must be plain, parameter-free messages. Keep the key and mark an
// incompatible name rather than inventing arguments or breaking an editor.
export function resolveBusinessName(bundle,language,key){
 if(!safeKey(key))return {text:String(key??''),missing:true,source:null,invalid:true};
 try{
  const result=translate(bundle,language,key);
  return {...result,invalid:false};
 }catch(e){if(e.status!==400)throw e;return {text:key,missing:true,source:null,invalid:true};}
}
export async function resolveMessages(input,options={}){
 const b=await loadLocalization(options);
 if(!input||!Array.isArray(input.messages)||input.messages.length>200||!b.config.languages.some(l=>l.code===input.language))throw Object.assign(Error('Requête linguistique invalide'),{status:400});
 return input.messages.map(m=>{
  if(m?.name===true)return resolveBusinessName(b,input.language,m.key);
  return translate(b,input.language,m?.key,m?.params??{});
 });
}
