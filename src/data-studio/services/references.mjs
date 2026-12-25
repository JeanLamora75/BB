import {readFile} from 'node:fs/promises';
export const config=JSON.parse(await readFile(new URL('../../../admin/data-studio/config/references.json',import.meta.url),'utf8'));
import {loadSharedReferences,translationId} from '../../../scripts/shared-references.mjs';
import {loadLocalization} from './localization.mjs';
const shared=await loadSharedReferences();
const domainConfig=JSON.parse(await readFile(new URL('../../../admin/data-studio/config/domain.json',import.meta.url),'utf8'));
const labels=await loadLocalization();
const names=(name,id)=>['fr','en'].map(lang=>{
 const key=name+'.'+translationId(id)+'.name';
 return labels.catalogs.get(lang)?.get(key)??labels.catalogs.get('en')?.get(key)??key;
});
export const domain={...domainConfig,
 injuries:Object.fromEntries(shared.injuries.injuries.map(({id,...injury})=>{const [fr,en]=names('injuries',id);return [id,{fr,en,...injury}];})),
 races:Object.fromEntries(shared.races.races.map(({id})=>[id,names('races',id)])),
 positions:Object.fromEntries(shared.positions.positions.map(({id})=>[id,names('positions',id)])),
 skills:Object.fromEntries(shared.skills.skills.map(({id,engineId})=>[id,[...names('skills',id),engineId]]))
};
export async function refreshInjuryDomain(){
 const catalogue=await loadSharedReferences();
 const localization=await loadLocalization();
 const next=Object.fromEntries(catalogue.injuries.injuries.map(({id,...injury})=>{
  const key='injuries.'+translationId(id)+'.name';
  const en=localization.catalogs.get('en')?.get(key)??key;
  const fr=localization.catalogs.get('fr')?.get(key)??en;
  return [id,{fr,en,...injury}];
 }));
 domain.injuries=next;
 return next;
}
import {validImageName,readImageFile} from './image-files.mjs';
import {validDestination} from './destinations.mjs';
import {isGeography,validCode,validGeographyKey,assertCapital} from './geography.mjs';
import {validateDomain} from './domain-validation.mjs';
// Server-side allowlist: only these fixed tables and columns may be addressed.
const allowed=Object.freeze({"regions":["reference_name","name_key","description_key"],"territories":["region_id","reference_name","name_key","description_key","capital_destination_id","coat_of_arms_file"],"destinations":["territory_id","american_name","name_key","description_key","category","illustration_file","panorama_code"],"triggers":["type"],"conditions":["target","metric","operator","value"],"sponsors":["name_key","description_key","slogan_key","logo_file","origin_destination_id","reach"],"items":["name_key","description_key","kind","resolution_code","price","icon_file","illustration_file"],"effects":["type","target","metric","reference_code","value","modality","duration","duration_condition_code"],"resolutions":["method","dice_sides"],"events":["trigger_code","condition_code","resolution_code","probability","cooldown_days","name_key","presentation_mode","opening_title_key","opening_description_key","opening_illustration_code","closing_title_key","closing_description_key","closing_illustration_code"],"objectives":["sponsor_code","name_key","target","metric","period","period_matches","reward_policy"]});
export function descriptor(table){
 if(!Object.hasOwn(allowed,table))throw Object.assign(Error('Référentiel non autorisé'),{status:404});
 const d=config[table];
 if(!d||Object.keys(d.fields).join(',')!==allowed[table].join(','))throw Error('Configuration invalide');
 return d;
}
const invalid=message=>Object.assign(Error(message),{status:400});
export function validateRecord(table,input,code){
 const d=descriptor(table);
 if(!input||typeof input!=='object'||Array.isArray(input))throw invalid('Données invalides');
 if(Object.keys(input).some(k=>k!=='code'&&!Object.hasOwn(d.fields,k)))throw invalid('Champ non autorisé');
 const id=code??input.code;
 if(!validCode(table,id)||(code!==undefined&&input.code!==undefined&&input.code!==code))throw invalid('Code invalide ou non modifiable');
 const result={code:id};
 for(const [key,f] of Object.entries(d.fields)){
  let v=input[key];
  if(v===null||v===''||v===undefined){if(f.optional){result[key]=null;continue;}throw invalid(f.label+' obligatoire');}
  if(f.kind==='integer'||f.kind==='percent'){
   if(typeof v!=='number'||!Number.isFinite(v)||(f.kind==='integer'&&(!Number.isInteger(v)||v<-2147483648||v>2147483647))||(f.min!==undefined&&v<f.min)||(f.max!==undefined&&v>f.max))throw invalid(f.label+' invalide');
   if(f.kind==='percent')v/=100;
  }else if(f.kind==='scalar'){
   if(!['string','number','boolean'].includes(typeof v)||(typeof v==='number'&&!Number.isFinite(v)))throw invalid('Valeur scalaire invalide');
   v=JSON.stringify(v);
  }else{
   if(typeof v!=='string'||!v.trim()||v.length>300||(f.choices&&!f.choices.includes(v))||(f.relation&&!validCode(f.relation,v)))throw invalid(f.label+' invalide');
   v=v.trim();
  }
  if(isGeography(table)&&['name_key','description_key'].includes(key)&&!validGeographyKey(table,v))throw invalid(f.label+' invalide');
  if(isGeography(table)&&['illustration_file','coat_of_arms_file'].includes(key)&&!validImageName(v))throw invalid(f.label+' : nom de fichier invalide');
  if(f.kind==='image'&&!validImageName(v))throw invalid(f.label+' : nom de fichier invalide');
  result[key]=v;
 }
 if(table==='events'&&result.presentation_mode===null)result.presentation_mode='legacy';
 if(table==='events'){
  for(const key of ['opening_illustration_code','closing_illustration_code'])if(result[key]!=null&&!(/^[a-z][a-z0-9_]{0,79}$/.test(result[key])))throw invalid('Illustration inconnue : '+result[key]);
 }
 if(table==='resolutions'&&((result.method==='dice')!==(result.dice_sides!==null)))throw invalid('Faces requises uniquement pour un dé');
 validateDomain(domain,table,result,invalid);
 return result;
}
export async function listRecords(db,table,{includeCreatedAt=false}={}){
 const d=descriptor(table);const cols=[isGeography(table)?'id AS code':'code',...Object.keys(d.fields),...(['conditions','effects'].includes(table)?['archived']:[]),...(includeCreatedAt?['created_at']:[])];
 const {rows}=await db.query('SELECT '+cols.join(',')+' FROM public.'+table+' ORDER BY code LIMIT 10001');
 if(rows.length>10000)throw invalid('Limite de 10 000 lignes dépassée');
 if(table==='events'){
 const links=await db.query('SELECT event_code,effect_code,phase FROM public.event_effects ORDER BY event_code,phase,sort_order');
 const grouped=new Map();for(const {event_code,...link} of links.rows){if(!grouped.has(event_code))grouped.set(event_code,[]);grouped.get(event_code).push(link);}
 for(const row of rows){row.probability=Number(row.probability)*100;row.systematic_effects=grouped.get(row.code)??[];}
 }
 return rows;
}
const enriched={events:["presentation_mode","opening_title_key","opening_description_key","opening_illustration_code","closing_title_key","closing_description_key","closing_illustration_code"],items:['description_key','icon_file','illustration_file'],sponsors:['description_key','slogan_key','logo_file','origin_destination_id','reach']};
export async function validateExternalReferences(table,input,old=null,options={}){
 const warnings=[],fingerprints={};
 for(const [key,f] of Object.entries(descriptor(table).fields)){
  const value=input[key];if(value==null)continue;
  if(f.kind==='destination'){const exists=options.db?(await options.db.query('SELECT id FROM public.destinations WHERE id=$1',[value])).rows.length===1:validDestination(value);if(!exists){if(old?.[key]===value)warnings.push(f.label+' indisponible : '+value);else throw invalid(f.label+' : destination inconnue');}fingerprints[key]=exists?value:null;}
  else if(f.kind==='image'){try{const img=await readImageFile(table,value,options);fingerprints[key]=img.fingerprint;}catch(e){if(old?.[key]===value&&[400,404].includes(e.status)){warnings.push(f.label+' indisponible : '+value);fingerprints[key]=null;}else if([400,404].includes(e.status))throw invalid(f.label+' : fichier indisponible ou invalide');else throw e;}}
 }
 return {warnings,fingerprints};
}
export async function saveRecord(db,table,input,code,options={}){
 if(table==='effects'&&code!==undefined&&!options.effectTransaction){
  return db.transaction(async client=>{
   await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
   const saved=await saveRecord(client,table,input,code,{...options,effectTransaction:true});
   const {validateChoiceFallbacks,validateImmersiveResolutionGraphs}=await import('./resolutions.mjs');
   await validateChoiceFallbacks(client);
   await validateImmersiveResolutionGraphs(client);
   return saved;
  });
 }
 if(table==='events'&&!options.eventLinksValidated&&!Object.hasOwn(input,'systematic_effects')){
  const trigger=await db.query('SELECT type FROM public.triggers WHERE code=$1',[input.trigger_code]);
  if(trigger.rows[0]?.type==='travel')throw invalid('Les effets systématiques du voyage doivent être fournis');
 }
 if(table==='events'&&Object.hasOwn(input,'systematic_effects')){
  const {systematic_effects:links,...record}=input;
  if(!Array.isArray(links)||links.length>200)throw invalid('Associations systématiques invalides');
  const seen=new Set();
  for(const link of links){if(!link||!['start','end'].includes(link.phase)||typeof link.effect_code!=='string'||!/^[a-z][a-z0-9_]{0,79}$/.test(link.effect_code))throw invalid('Association systématique invalide');const key=link.phase+':'+link.effect_code;if(seen.has(key))throw invalid('Effet systématique dupliqué');seen.add(key);}
  return db.transaction(async client=>{
   await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
   const event=validateRecord(table,record,code);
   const trigger=await client.query('SELECT type FROM public.triggers WHERE code=$1 FOR SHARE',[event.trigger_code]);
   if(trigger.rows[0]?.type==='travel'){
    const existing=await client.query("SELECT e.code FROM public.events e JOIN public.triggers t ON t.code=e.trigger_code WHERE t.type='travel' AND e.code<>$1",[event.code]);
    if(existing.rows.length)throw invalid('Un seul événement de voyage est autorisé');
    if(event.probability!==1||event.cooldown_days!==0||event.condition_code!==null||links.length!==2||links.filter(x=>x.phase==='start').length!==1||links.filter(x=>x.phase==='end').length!==1)throw invalid('Configuration de voyage invalide');
    for(const link of links){const found=await client.query('SELECT type,target,metric,value,modality FROM public.effects WHERE code=$1 AND NOT archived FOR SHARE',[link.effect_code]);const e=found.rows[0];if(!e||e.type!=='stat_delta'||e.modality!=='instant'||!Number.isSafeInteger(e.value)||(link.phase==='start'?e.target!=='team'||e.metric!=='treasury'||e.value>0:e.target!=='all_characters'||e.metric!=='fatigue'||e.value<0))throw invalid('Effet systématique de voyage incompatible');}
   }
   const saved=await saveRecord(client,table,record,code,{...options,eventLinksValidated:true});
   const id=saved.code;
   await client.query('SELECT code FROM public.events WHERE code=$1 FOR UPDATE',[id]);
   for(const link of links){const found=await client.query("SELECT code FROM public.effects WHERE code=$1 AND NOT archived AND modality='instant' FOR SHARE",[link.effect_code]);if(!found.rows.length)throw invalid('Effet systématique inconnu ou incompatible');}
   await client.query('DELETE FROM public.event_effects WHERE event_code=$1',[id]);
   const order={start:0,end:0};
   for(const link of links)await client.query('INSERT INTO public.event_effects(event_code,effect_code,phase,sort_order) VALUES($1,$2,$3,$4)',[id,link.effect_code,link.phase,order[link.phase]++]);
   return saved;
  });
 }

 const extras=enriched[table]??[];
 let old=null;
 if(code!==undefined&&extras.some(k=>Object.hasOwn(input,k))){
  const found=await db.query('SELECT '+extras.join(',')+' FROM public.'+table+' WHERE code=$1',[code]);old=found.rows[0]??null;
 }
 const r=validateRecord(table,input,code);
 if(table==='events'){
  const effective={...r};
  if(old)for(const key of extras)if(!Object.hasOwn(input,key))effective[key]=old[key];
  if(code!==undefined&&!old){
   const found=await db.query('SELECT '+extras.join(',')+' FROM public.events WHERE code=$1',[code]);
   for(const key of extras)if(!Object.hasOwn(input,key)&&found.rows[0])effective[key]=found.rows[0][key];
  }
  for(const key of ['opening_illustration_code','closing_illustration_code']){
   if(effective[key]==null)continue;
   const found=await db.query('SELECT code,archived FROM public.event_illustrations WHERE code=$1',[effective[key]]);
   if(!found.rows.length)throw invalid('Illustration inconnue : '+effective[key]);
   if(found.rows[0].archived&&Object.hasOwn(input,key)&&old?.[key]!==effective[key])throw invalid('Illustration archivée : '+effective[key]);
  }
  if(effective.presentation_mode==='immersive'){
   const trigger=await db.query('SELECT type FROM public.triggers WHERE code=$1',[r.trigger_code]);
   if(trigger.rows[0]?.type==='travel'&&extras.filter(k=>k!=='presentation_mode').some(k=>!effective[k]))throw invalid('Ouverture et conclusion immersives du voyage obligatoires');
   const graph=await db.query(`WITH RECURSIVE reachable(code) AS (
    SELECT $1::text UNION SELECT o.next_resolution_code FROM public.outcomes o JOIN reachable p ON p.code=o.resolution_code WHERE o.next_resolution_code IS NOT NULL
   ) SELECT r.code FROM reachable p LEFT JOIN public.resolutions r ON r.code=p.code WHERE r.code IS NULL OR (r.method='choice' AND NOT EXISTS(SELECT 1 FROM public.outcomes o WHERE o.resolution_code=r.code AND o.code=r.automatic_choice_code AND o.availability_condition_code IS NULL))`,[r.resolution_code]);
   if(graph.rows.length)throw invalid('Chaque résolution à choix immersive exige un choix automatique inconditionnel');
   const {validateCascadeGraph,validateChoiceFallbacks}=await import('./resolutions.mjs');
   await validateCascadeGraph(db,r.resolution_code);
   await validateChoiceFallbacks(db);
  }
 }
 await validateExternalReferences(table,r,old,{...options,db});
 if(table==='territories')await assertCapital(db,r);
 for(const k of extras)if(!Object.hasOwn(input,k))delete r[k];
 if(table==='effects'&&r.type.startsWith('item_')||table==='conditions'&&r.metric==='inventory'){const found=await db.query('SELECT code FROM public.items WHERE code=$1',[table==='effects'?r.reference_code:JSON.parse(r.value)]);if(!found.rows.length)throw invalid('Objet inconnu');}
 if(table==='effects'&&r.duration_condition_code||table==='events'&&r.condition_code){const found=await db.query('SELECT code FROM public.conditions WHERE code=$1 AND NOT archived',[r.duration_condition_code??r.condition_code]);if(!found.rows.length)throw invalid('Condition archivée ou inconnue');}
 if(table==='triggers'&&code!==undefined){
  const found=await db.query("SELECT t.type,EXISTS(SELECT 1 FROM public.events e WHERE e.trigger_code=t.code) AS used FROM public.triggers t WHERE t.code=$1",[code]);
  const previous=found.rows[0];
  if(previous?.used&&previous.type!==r.type&&(previous.type==='travel'||r.type==='travel'))throw invalid('Impossible de changer le type de voyage d’un déclencheur utilisé');
 }
 if(table==='effects'&&code!==undefined){
  const found=await db.query("SELECT DISTINCT l.phase FROM public.event_effects l JOIN public.events e ON e.code=l.event_code JOIN public.triggers t ON t.code=e.trigger_code WHERE l.effect_code=$1 AND t.type='travel'",[code]);
  for(const {phase} of found.rows){
   if(r.type!=='stat_delta'||r.modality!=='instant'||!Number.isSafeInteger(r.value)||(phase==='start'?r.target!=='team'||r.metric!=='treasury'||r.value>0:r.target!=='all_characters'||r.metric!=='fatigue'||r.value<0))throw invalid('Modification incompatible avec un effet systématique de voyage');
  }
 }
 if(['conditions','effects'].includes(table))r.archived=false;
 const pk=isGeography(table)?'id':'code';const keys=Object.keys(r).map(k=>k==='code'?pk:k),values=Object.values(r);
 const sql=code===undefined?'INSERT INTO public.'+table+' ('+keys.join(',')+') VALUES ('+keys.map((_,i)=>'$'+(i+1)).join(',')+') RETURNING '+(isGeography(table)?'id AS code':'code'):'UPDATE public.'+table+' SET '+keys.slice(1).map((k,i)=>k+'=$'+(i+2)).join(',')+' WHERE '+pk+'=$1 RETURNING '+(isGeography(table)?'id AS code':'code');
 if(table==='resolutions'&&code!==undefined){const guard=await db.query('SELECT r.method,r.dice_sides,EXISTS(SELECT 1 FROM public.outcomes o WHERE o.resolution_code=r.code) AS configured FROM public.resolutions r WHERE r.code=$1',[code]);const old=guard.rows[0];if(old?.configured&&(old.method!==r.method||old.dice_sides!==r.dice_sides))throw Object.assign(Error('Utilisez l’éditeur spécialisé pour modifier une résolution configurée'),{status:409});}
 const result=await db.query(sql,values);
 if(!result.rowCount)throw Object.assign(Error('Enregistrement introuvable'),{status:404});
 return result.rows[0];
}
export async function deleteRecord(db,table,code){
 descriptor(table);if(!validCode(table,code))throw invalid('Code invalide');
 if(isGeography(table))throw Object.assign(Error('Suppression géographique non autorisée pendant le spike'),{status:409});
 const result=await db.query('DELETE FROM public.'+table+' WHERE code=$1 RETURNING code',[code]);
 if(!result.rowCount)throw Object.assign(Error('Enregistrement introuvable'),{status:404});
 return result.rows[0];
}

const incoming=Object.freeze({
 regions:[['territories','region_id','id','Territoires']],
 territories:[['destinations','territory_id','id','Destinations']],
 destinations:[['territories','capital_destination_id','id','Capitales'],['sponsors','origin_destination_id','code','Sponsors']],
 triggers:[['events','trigger_code','code','Événements']],
 conditions:[['events','condition_code','code','Événements'],['effects','duration_condition_code','code','Effets conditionnels']],
 sponsors:[['objectives','sponsor_code','code','Objectifs']],
 resolutions:[['events','resolution_code','code','Événements'],['items','resolution_code','code','Objets'],['outcomes','resolution_code','code','Résultats'],['outcomes','next_resolution_code','code','Résolutions secondaires']],
 effects:[['event_effects','effect_code','event_code','Événements systématiques'],['outcome_effects','effect_code','outcome_code','Résultats associés'],['objective_rewards','effect_code','objective_code','Objectifs récompensés']],
 objectives:[['objective_rewards','objective_code','effect_code','Récompenses associées']],
 events:[],items:[['effects','reference_code','code','Effets sur inventaire']]
});
export async function dependencies(db,table,code){
 descriptor(table);if(!validCode(table,code))throw invalid('Code invalide');
 const groups=[];
 for(const [source,fk,key,label] of incoming[table]){
  const {rows}=await db.query('SELECT DISTINCT '+key+' AS code FROM public.'+source+' WHERE '+fk+'=$1 ORDER BY '+key+' LIMIT 101',[code]);
  if(rows.length)groups.push({label,table:source,codes:rows.slice(0,100).map(r=>r.code),truncated:rows.length>100});
 }
 return groups;
}
export async function updateWithDependencies(db,table,code,input,confirmed=false,options={}){
 // PostgreSQL constraints remain authoritative; warning is a UX safeguard, not a lock.
 const groups=await dependencies(db,table,code);
 if(groups.length&&!confirmed)throw Object.assign(Error(isGeography(table)?'Cette donnée géographique est utilisée. Confirmez la modification.':'Cette donnée est utilisée. Confirmez la modification ou dupliquez-la.'),{status:409});
 return saveRecord(db,table,input,code,options);
}
