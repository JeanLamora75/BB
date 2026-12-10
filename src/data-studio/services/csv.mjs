import {createHash} from 'node:crypto';
import {descriptor,validateRecord,listRecords,saveRecord,dependencies,domain,validateExternalReferences} from './references.mjs';
const bad=message=>Object.assign(Error(message),{status:400});
export function parseCsv(text){
 if(typeof text!=='string'||Buffer.byteLength(text,'utf8')>512000||text.includes('\0'))throw bad('CSV invalide ou trop volumineux (500 Ko maximum)');
 text=text.replace(/^\uFEFF/,'');
 const rows=[];let row=[],field='',quoted=false,closed=false;
 const endField=()=>{row.push(field);field='';closed=false;};
 const endRow=()=>{endField();rows.push(row);row=[];if(rows.length>1001)throw bad('1000 lignes maximum par import');};
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c===';'){endField();continue;}
  if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;endRow();continue;}
  if(closed)throw bad('Caractère après guillemet fermant');
  if(c==='"'){if(field.length)throw bad('Guillemet inattendu');quoted=true;}else field+=c;
 }
 if(quoted)throw bad('Guillemet non fermé');
 if(row.length||field.length||closed)endRow();
 return rows;
}
const encode=v=>{const s=String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
export function csvColumns(table){return ['code',...Object.keys(descriptor(table).fields)];}
export function serializeCsv(table,rows){
 const fields=descriptor(table).fields,cols=csvColumns(table);
 return '\uFEFF'+[cols.join(';'),...rows.filter(r=>!r.archived).map(r=>cols.map(k=>encode(fields[k]?.kind==='scalar'?JSON.stringify(r[k]):r[k])).join(';'))].join('\r\n')+'\r\n';
}
const legacyColumns={
 conditions:['code','metric','operator','value'],
 effects:['code','type','target','value','duration_matches'],
 objectives:['code','sponsor_code','name_key','metric','scope','reward_policy']
};
const sameHeader=(actual,expected)=>Array.isArray(actual)&&actual.length===expected.length&&new Set(actual).size===expected.length&&expected.every(k=>actual.includes(k));
function convertLegacy(table,header,row){
 if(row.length!==header.length)throw bad('Nombre de colonnes incorrect');
 const raw=Object.fromEntries(header.map((k,i)=>[k,row[i]]));
 if(table==='conditions'){
  if(raw.metric==='health'||raw.metric==='severely_injured')throw bad('Ancienne condition incompatible : choisir explicitement une donnée BB sans HP');
  const metric=({strength:'st',reputation:'popularity'}[raw.metric]??raw.metric);
  if(!['eligible','active','tavern_accessible','in_match','st','popularity','treasury'].includes(metric))throw bad('Ancienne métrique non convertible automatiquement');
  return {...raw,target:metric==='treasury'?'team':'character',metric};
 }
 if(table==='effects'){
  if(['health_delta','health_restore'].includes(raw.type))throw bad('Ancien effet HP : aucune conversion automatique en blessure, fatigue ou moral');
  const metric=({strength_delta:'st',reputation_delta:'popularity',treasury_delta:'treasury'})[raw.type];
  if(!metric)throw bad('Ancien type d’effet inconnu');
  if(raw.target!==(metric==='treasury'?'team':'character'))throw bad('Ancienne cible incompatible');
  if(raw.duration_matches&&metric!=='st')throw bad('Ancienne durée incompatible');
  if(metric==='st'&&!raw.duration_matches)throw bad('Force sans durée : préciser explicitement la modalité (permanente, équipement…) dans le nouveau modèle');
  return {code:raw.code,type:'stat_delta',target:raw.target,metric,reference_code:'',value:raw.value,modality:raw.duration_matches?'matches':'instant',duration:raw.duration_matches,duration_condition_code:''};
 }
 if(!['match','team'].includes(raw.scope))throw bad('Ancienne portée inconnue');
 const {scope,...rest}=raw;return {...rest,target:'team',period:scope==='team'?'career':'match',period_matches:''};
}
function convert(table,header,row){
 const d=descriptor(table),input={};
 if(row.length!==header.length)throw bad('Nombre de colonnes incorrect');
 for(let i=0;i<header.length;i++){
  const k=header[i],f=d.fields[k],s=row[i];let v=s;
  if(f?.optional&&s==='')v=null;
  else if(f?.kind==='scalar'){try{v=JSON.parse(s);}catch{throw bad(f.label+' : valeur JSON scalaire requise');}}
  else if(['integer','percent'].includes(f?.kind)){
   if(!/^-?\d+(?:[.,]\d+)?$/.test(s))throw bad(f.label+' : nombre invalide');
   v=Number(s.replace(',','.'));
  }
  input[k]=v;
 }
 validateRecord(table,input);return input;
}
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function previewCsv(db,table,text,options={}){
 const cols=csvColumns(table),rows=parseCsv(text),header=rows.shift();
 const legacy=legacyColumns[table]&&sameHeader(header,legacyColumns[table]);
 const directLegacy=(table==='items'&&sameHeader(header,['code','name_key','kind','resolution_code','price']))||(table==='sponsors'&&[['code','name_key'],cols.filter(k=>k!=='logo_file')].some(h=>sameHeader(header,h)));
 if(!sameHeader(header,cols)&&!legacy&&!directLegacy)throw bad('En-tête incompatible avec ce référentiel : '+cols.join(';'));
 const existing=new Map((await listRecords(db,table)).map(r=>[r.code,r]));
 const fields=descriptor(table).fields,relations=new Map();
 const relationNames=new Set(Object.values(fields).filter(f=>f.relation).map(f=>f.relation));
 if(['effects','conditions'].includes(table))relationNames.add('items');
 for(const name of relationNames)relations.set(name,new Set((await listRecords(db,name)).filter(r=>!r.archived).map(r=>r.code)));
 const seen=new Set(),entries=[];
 for(const [i,row] of rows.entries()){
  const entry={line:i+2,code:row[header.indexOf('code')]??'',action:'error',warnings:[]};
  try{
   if(seen.has(entry.code))throw bad('Code dupliqué dans le CSV');
   seen.add(entry.code);
   const converted=legacy?convertLegacy(table,header,row):null;
   const old=existing.get(entry.code);
   if(directLegacy&&row.length!==header.length)throw bad('Nombre de colonnes incorrect');
   const input=legacy?convert(table,cols,cols.map(k=>converted[k]??'')):directLegacy?convert(table,cols,cols.map(k=>header.includes(k)?row[header.indexOf(k)]??'':old?.[k]??'')):convert(table,header,row);
   if(directLegacy)entry.warnings.push('Ancien format : champs absents conservés');
   if(legacy)entry.warnings.push('Ancien format : conversion contrôlée vers le modèle BB');
   const normalized=validateRecord(table,input);
   const external=await validateExternalReferences(table,normalized,old,options);entry.warnings.push(...external.warnings);entry.external=external.fingerprints;
   for(const [k,f] of Object.entries(fields))if(f.relation&&input[k]!==null&&!relations.get(f.relation).has(input[k]))throw bad(f.label+' : référence inconnue '+input[k]);
   if(table==='effects'&&input.type.startsWith('item_')&&!relations.get('items').has(input.reference_code)||table==='conditions'&&input.metric==='inventory'&&!relations.get('items').has(input.value))throw bad('Objet référencé inconnu');
   if(table==='objectives'&&domain.metrics[input.metric]?.availability!=='available')entry.warnings.push('Métrique '+domain.metrics[input.metric].availability+' : vérifier la disponibilité moteur, simulation possible');
   let unchanged=false;
   if(old&&!old.archived){
    try{unchanged=digest(validateRecord(table,Object.fromEntries(Object.entries(old).filter(([k])=>k==='code'||Object.hasOwn(fields,k)))))===digest(normalized);}catch(e){if(e.status!==400)throw e;entry.warnings.push('Ancienne définition invalide : correction explicite');}
   }
   if(old?.archived)entry.warnings.push('Réactivation explicite d’une définition archivée après validation');
   if(table==='resolutions'&&old&&!unchanged){const guard=await db.query('SELECT EXISTS(SELECT 1 FROM public.outcomes WHERE resolution_code=$1) AS configured',[input.code]);if(guard.rows[0]?.configured&&(old.method!==input.method||old.dice_sides!==input.dice_sides))throw bad('Résolution configurée : utiliser l’éditeur spécialisé');}
   entry.action=!old?'add':unchanged?'unchanged':'update';
   entry.input=input;entry.before=old??null;
   if(entry.action==='update'){
    const groups=await dependencies(db,table,input.code);
    if(groups.length)entry.warnings.push('Donnée partagée : '+groups.map(g=>g.label+' ('+g.codes.join(', ')+(g.truncated?' …':'')+')').join(' ; '));
   }
   if(input.name_key)entry.warnings.push('Traduction non vérifiée à ce stade : '+input.name_key);
  }catch(e){if(e.status!==400)throw e;entry.action='error';entry.error=e.message;}
  entries.push(entry);
 }
 const counts={add:0,update:0,unchanged:0,error:0};for(const e of entries)counts[e.action]++;
 return {counts,entries,fingerprint:digest({table,text,entries})};
}
export async function confirmCsv(db,table,text,fingerprint,options={}){
 return db.transaction(async client=>{
  // A serializable snapshot plus revalidation prevents committing a stale preview.
  await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
  const plan=await previewCsv(client,table,text,options);
  if(plan.counts.error)throw bad('Import bloqué : corrigez toutes les erreurs');
  if(plan.fingerprint!==fingerprint)throw Object.assign(Error('Aperçu périmé : contrôlez de nouveau le CSV'),{status:409});
  for(const entry of plan.entries){
   if(entry.action==='add')await saveRecord(client,table,entry.input,undefined,options);
   else if(entry.action==='update')await saveRecord(client,table,entry.input,entry.code,options);
  }
  return plan.counts;
 });
}
