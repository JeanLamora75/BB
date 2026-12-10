import {createHash} from 'node:crypto';
import {parseCsv} from './csv.mjs';
import {loadLocalization,parseDictionary,flattenDictionary} from './localization.mjs';
import {listTranslations,planTranslationChanges,persistTranslationChanges,serializeTranslationWrite} from './translation-manager.mjs';
const bad=m=>Object.assign(Error(m),{status:400}),conflict=m=>Object.assign(Error(m),{status:409});
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const encode=v=>{const s=String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
const columns=c=>['key',c.defaultLanguage,...c.languages.map(l=>l.code).filter(l=>l!==c.defaultLanguage)];
// Flatten plural forms into separate CSV keys; no raw JSON required from translators.
const forms=['zero','one','two','few','many','other'];
export async function exportTranslationCsv({template=false,domain=null}={},options={}){
 const p=await listTranslations(options),cols=columns(p.config),rows=[];
 if(domain!==null&&!p.config.domains.includes(domain))throw bad('Domaine inconnu');
 if(!template)for(const row of p.rows){
  if(domain&&row.domain!==domain)continue;
  const plural=Object.values(row.values).some(v=>v!==null&&typeof v==='object');
  if(plural){for(const f of forms)if(Object.values(row.values).some(v=>v&&typeof v==='object'&&Object.hasOwn(v,f)))rows.push([row.key+'.'+f,...cols.slice(1).map(l=>row.values[l]?.[f]??'')]);}
  else rows.push([row.key,...cols.slice(1).map(l=>row.values[l]??'')]);
 }
 return '\uFEFF'+[cols.join(';'),...rows.map(row=>row.map(encode).join(';'))].join('\r\n')+'\r\n';
}
async function prepare(text,options){
 const b=await loadLocalization(options),cols=columns(b.config),rows=parseCsv(text),header=rows.shift();
 if(!header||JSON.stringify(header)!==JSON.stringify(cols))throw bad('En-tête attendu : '+cols.join(';'));
 const seen=new Set(),entries=[],changesByKey=new Map();
 for(const [index,row] of rows.entries()){
  const entry={line:index+2,key:row[0]??'',action:'unchanged',cells:[],warnings:[]};entries.push(entry);
  try{
   if(row.length!==cols.length)throw bad('Nombre de colonnes incorrect');
   if(seen.has(entry.key))throw bad('Clé dupliquée');seen.add(entry.key);
   const parts=entry.key.split('.'),last=parts.at(-1),form=forms.includes(last)?last:null,base=form?parts.slice(0,-1).join('.'):entry.key;
   if(base.length>500||!b.config.domains.includes(parts[0])||base.split('.').length<2||!base.split('.').slice(1).every(p=>/^[a-z][a-z0-9_]{0,79}$/.test(p)&&!['constructor','prototype','__proto__',...forms].includes(p)))throw bad('Clé invalide');
   for(let j=1;j<cols.length;j++){
    const language=cols[j],old=b.catalogs.get(language).get(base),cell=row[j];
    if(!cell.trim())continue; // empty or whitespace-only: never delete
    if(old!==undefined&&(typeof old==='object')!==!!form)throw bad('Type texte/pluriel incompatible');
    const before=form?old?.[form]:old;
    entry.cells.push({language,before:before??null,after:cell});
    if(before===cell)continue;
    const k=language+':'+base;
    let group=changesByKey.get(k);
    if(!group){group={language,key:base,value:form?{...(old??{})}:cell,plural:!!form};changesByKey.set(k,group);}
    if(group.plural!==!!form)throw bad('Type contradictoire pour la clé');
    if(form)group.value[form]=cell;else group.value=cell;
    if(entry.action!=='add')entry.action=before===undefined?'add':'update';
   }
  }catch(e){entry.action='error';entry.error=e.message;}
 }
 const changes=[...changesByKey.values()].map(({plural,...i})=>i);
 let next;
 try{next=planTranslationChanges(b,changes);}catch(e){entries.push({line:null,key:'',action:'error',cells:[],warnings:[],error:e.message});}
 if(next)for(const e of entries){
  if(e.action==='error')continue;
  const parts=e.key.split('.'),base=forms.includes(parts.at(-1))?parts.slice(0,-1).join('.'):e.key;
  const missing=cols.slice(1).filter(l=>!next.catalogs.get(l).has(base));
  if(missing.length)e.warnings.push('Traductions manquantes : '+missing.join(', '));
 }
 const counts={add:0,update:0,unchanged:0,error:0};for(const e of entries)counts[e.action]++;
 const fingerprint=digest({text,config:b.config,catalogs:[...b.catalogs].map(([l,m])=>[l,[...m].sort(([a],[b])=>a.localeCompare(b))]),entries});
 return {b,changes,public:{entries,counts,fingerprint}};
}
export async function previewTranslationCsv(text,options={}){return (await prepare(text,options)).public;}
export function confirmTranslationCsv(text,fingerprint,options={}){
 return serializeTranslationWrite(async()=>{
  const p=await prepare(text,options);
  if(p.public.counts.error)throw bad('Import bloqué : corriger toutes les erreurs');
  if(p.public.fingerprint!==fingerprint)throw conflict('Aperçu périmé : contrôler de nouveau le CSV');
  if(p.changes.length)await persistTranslationChanges(p.b,p.changes,options);
  return p.public.counts;
 });
}
