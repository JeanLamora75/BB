import {createHash} from 'node:crypto';
import {descriptor,validateRecord,listRecords,saveRecord,dependencies} from './references.mjs';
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
 return '\uFEFF'+[cols.join(';'),...rows.map(r=>cols.map(k=>encode(fields[k]?.kind==='scalar'?JSON.stringify(r[k]):r[k])).join(';'))].join('\r\n')+'\r\n';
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
export async function previewCsv(db,table,text){
 const cols=csvColumns(table),rows=parseCsv(text),header=rows.shift();
 if(!header||header.length!==cols.length||new Set(header).size!==cols.length||cols.some(k=>!header.includes(k)))throw bad('En-tête incompatible avec ce référentiel : '+cols.join(';'));
 const existing=new Map((await listRecords(db,table)).map(r=>[r.code,r]));
 const fields=descriptor(table).fields,relations=new Map();
 for(const f of Object.values(fields))if(f.relation&&!relations.has(f.relation))relations.set(f.relation,new Set((await listRecords(db,f.relation)).map(r=>r.code)));
 const seen=new Set(),entries=[];
 for(const [i,row] of rows.entries()){
  const entry={line:i+2,code:row[header.indexOf('code')]??'',action:'error',warnings:[]};
  try{
   if(seen.has(entry.code))throw bad('Code dupliqué dans le CSV');
   seen.add(entry.code);
   const input=convert(table,header,row);
   const normalized=validateRecord(table,input);
   for(const [k,f] of Object.entries(fields))if(f.relation&&input[k]!==null&&!relations.get(f.relation).has(input[k]))throw bad(f.label+' : référence inconnue '+input[k]);
   const old=existing.get(input.code);
   const unchanged=old&&!old.archived&&digest(validateRecord(table,Object.fromEntries(Object.entries(old).filter(([k])=>k==='code'||Object.hasOwn(fields,k)))))===digest(normalized);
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
export async function confirmCsv(db,table,text,fingerprint){
 return db.transaction(async client=>{
  // A serializable snapshot plus revalidation prevents committing a stale preview.
  await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
  const plan=await previewCsv(client,table,text);
  if(plan.counts.error)throw bad('Import bloqué : corrigez toutes les erreurs');
  if(plan.fingerprint!==fingerprint)throw Object.assign(Error('Aperçu périmé : contrôlez de nouveau le CSV'),{status:409});
  for(const entry of plan.entries){
   if(entry.action==='add')await saveRecord(client,table,entry.input);
   else if(entry.action==='update')await saveRecord(client,table,entry.input,entry.code);
  }
  return plan.counts;
 });
}
