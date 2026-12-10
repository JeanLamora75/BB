import {validateRecord,saveRecord} from './references.mjs';
const bad=message=>Object.assign(Error(message),{status:400});
const conflict=message=>Object.assign(Error(message),{status:409});
const validCode=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
export function validateResolution(input){
 const resolution=validateRecord('resolutions',input?.resolution);
 const rows=input?.outcomes;
 if(!Array.isArray(rows)||rows.length<1||rows.length>100)throw bad('1 à 100 résultats requis');
 if(resolution.method==='dice'&&(resolution.dice_sides>100||rows.length!==resolution.dice_sides))throw bad('Une issue par face du dé (100 faces maximum)');
 if(resolution.method==='fixed'&&rows.length!==1)throw bad('Un résultat fixe unique est requis');
 const codes=new Set(),faces=new Set();
 const outcomes=rows.map((row,i)=>{
  if(!row||!validCode(row.code)||codes.has(row.code))throw bad('Code de résultat invalide ou dupliqué');
  codes.add(row.code);
  const face=row.face??null,weight=row.weight??null;
  if(resolution.method==='dice'){
   if(!Number.isInteger(face)||face<1||face>resolution.dice_sides||faces.has(face)||weight!==null)throw bad('Faces distinctes et complètes, sans poids');
   faces.add(face);
  }else if(resolution.method==='weighted'){
   if(face!==null||typeof weight!=='number'||!Number.isFinite(weight)||weight<=0||weight>1e9)throw bad('Poids strictement positif (maximum 1 milliard), sans face');
  }else if(face!==null||weight!==null)throw bad('Résultat fixe sans face ni poids');
  return {code:row.code,face,weight,sort_order:i};
 });
 return {resolution,outcomes};
}
export function drawResolution(input,forcedCode=null,random=Math.random){
 const {resolution,outcomes}=validateResolution(input);
 if(forcedCode!==null){const row=outcomes.find(x=>x.code===forcedCode);if(!row)throw bad('Résultat forcé inconnu');return row;}
 if(resolution.method==='fixed')return outcomes[0];
 const u=random();if(!Number.isFinite(u)||u<0||u>=1)throw bad('Tirage invalide');
 if(resolution.method==='dice')return outcomes.find(x=>x.face===Math.floor(u*resolution.dice_sides)+1);
 let ticket=u*outcomes.reduce((sum,x)=>sum+x.weight,0);
 for(const row of outcomes){ticket-=row.weight;if(ticket<0)return row;}
 return outcomes.at(-1);
}
export async function getResolution(db,code){
 if(!validCode(code))throw bad('Code invalide');
 const r=await db.query('SELECT code,method,dice_sides FROM public.resolutions WHERE code=$1',[code]);
 if(!r.rows.length)throw Object.assign(Error('Résolution introuvable'),{status:404});
 const o=await db.query('SELECT code,face,weight,sort_order FROM public.outcomes WHERE resolution_code=$1 ORDER BY sort_order',[code]);
 return {resolution:r.rows[0],outcomes:o.rows.map(x=>({...x,weight:x.weight===null?null:Number(x.weight)}))};
}
export async function storeResolution(db,input,existingCode=null,confirmed=false){
 const {resolution,outcomes}=validateResolution(input);
 if(existingCode!==null&&existingCode!==resolution.code)throw bad('Code de résolution non modifiable');
 return db.transaction(async client=>{
  await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
  if(existingCode!==null){
   const locked=await client.query('SELECT code FROM public.resolutions WHERE code=$1 FOR UPDATE',[existingCode]);
   if(!locked.rowCount)throw Object.assign(Error('Résolution introuvable'),{status:404});
   if(!confirmed)throw conflict('Confirmez la modification de la résolution et de ses résultats');
   const old=await getResolution(client,existingCode);
   // Existing outcome codes are stable. Removing an outcome is explicit in the editor;
   // FK constraints refuse deletion if it is used, including associations.
   const keep=new Set(outcomes.map(x=>x.code));
   for(const row of old.outcomes)if(!keep.has(row.code))await client.query('DELETE FROM public.outcomes WHERE resolution_code=$1 AND code=$2',[existingCode,row.code]);
   // Free unique face/order slots before reordering, preserving associations.
   const offset=Math.max(0,...old.outcomes.map(x=>x.sort_order))+outcomes.length+1;
   await client.query('UPDATE public.outcomes SET face=NULL,weight=NULL,sort_order=sort_order+$2 WHERE resolution_code=$1',[existingCode,offset]);
   await client.query('UPDATE public.resolutions SET method=$2,dice_sides=$3 WHERE code=$1',[existingCode,resolution.method,resolution.dice_sides]);
   const previous=new Set(old.outcomes.map(x=>x.code));
   for(const row of outcomes){
    if(previous.has(row.code))await client.query('UPDATE public.outcomes SET face=$3,weight=$4,sort_order=$5 WHERE resolution_code=$1 AND code=$2',[resolution.code,row.code,row.face,row.weight,row.sort_order]);
    else await client.query('INSERT INTO public.outcomes(code,resolution_code,face,weight,sort_order) VALUES($1,$2,$3,$4,$5)',[row.code,resolution.code,row.face,row.weight,row.sort_order]);
   }
  }else{
   await saveRecord(client,'resolutions',resolution);
   for(const row of outcomes)await client.query('INSERT INTO public.outcomes(code,resolution_code,face,weight,sort_order) VALUES($1,$2,$3,$4,$5)',[row.code,resolution.code,row.face,row.weight,row.sort_order]);
  }
  return getResolution(client,resolution.code);
 });
}
