import {validateRecord,saveRecord} from './references.mjs';
const bad=message=>Object.assign(Error(message),{status:400});
const conflict=message=>Object.assign(Error(message),{status:409});
const validCode=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
export function validateResolution(input){
 const {automatic_choice_code,...base}=input?.resolution??{};
 const resolution=validateRecord('resolutions',base);
 const rows=input?.outcomes;
 if(!Array.isArray(rows)||rows.length<1||rows.length>100)throw bad('1 à 100 résultats requis');
 if(resolution.method==='dice'&&(resolution.dice_sides>100||rows.length!==resolution.dice_sides))throw bad('Une issue par face du dé (100 faces maximum)');
 if(resolution.method==='fixed'&&rows.length!==1)throw bad('Un résultat fixe unique est requis');
 const codes=new Set(),faces=new Set();
 const translationKey=k=>typeof k==='string'&&k.trim()===k&&k.length>0&&k.length<=300;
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
  const next=row.next_resolution_code;
  if(next!==undefined&&next!==null&&!validCode(next))throw bad('Résolution secondaire invalide');
  const effects=row.effects;
  if(effects!==undefined&&(!Array.isArray(effects)||effects.length>100||effects.some(x=>!validCode(x))||new Set(effects).size!==effects.length))throw bad('Effets invalides ou dupliqués pour '+row.code);
  const choice=resolution.method==='choice';
  if(choice&&(!translationKey(row.name_key)||!translationKey(row.description_key)||row.availability_condition_code!=null&&!validCode(row.availability_condition_code)))throw bad('Libellé, description ou condition de choix invalide');
  if(row.narrative_mode!==undefined&&!['narrative','silent'].includes(row.narrative_mode))throw bad('Mode narratif invalide');
  if(choice&&row.narrative_mode==='silent')throw bad('Un choix interactif ne peut être silencieux');
  if(row.illustration_code!=null&&!(typeof row.illustration_code==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(row.illustration_code)))throw bad('Illustration inconnue');
  if(!choice&&[row.name_key,row.description_key].some(k=>k!=null&&!translationKey(k)))throw bad('Traduction de résultat invalide');
  return {code:row.code,face,weight,sort_order:i,...(row.narrative_mode===undefined?{}:{narrative_mode:row.narrative_mode}),...(row.illustration_code===undefined?{}:{illustration_code:row.illustration_code}),...(!choice?Object.fromEntries(['name_key','description_key'].filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]])):{}),...(choice?{name_key:row.name_key,description_key:row.description_key,availability_condition_code:row.availability_condition_code??null}:{}),...(next===undefined?{}:{next_resolution_code:next}),...(effects===undefined?{}:{effects:[...effects]})};
 });
 if(Object.hasOwn(input.resolution,'automatic_choice_code')){
  const code=input.resolution.automatic_choice_code;
  if(code!=null&&(resolution.method!=='choice'||!outcomes.some(o=>o.code===code&&!o.availability_condition_code)))throw bad('Choix automatique invalide ou conditionnel');
  resolution.automatic_choice_code=code??null;
 }
 return {resolution,outcomes};
}
export function drawResolution(input,forcedCode=null,random=Math.random){
 const {resolution,outcomes}=validateResolution(input);
 if(resolution.method==='choice')throw bad('Une sélection explicite est requise pour cette résolution');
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
 const r=await db.query('SELECT code,method,dice_sides,automatic_choice_code FROM public.resolutions WHERE code=$1',[code]);
 if(!r.rows.length)throw Object.assign(Error('Résolution introuvable'),{status:404});
 const o=await db.query('SELECT code,face,weight,sort_order,next_resolution_code,name_key,description_key,availability_condition_code,narrative_mode,illustration_code FROM public.outcomes WHERE resolution_code=$1 ORDER BY sort_order',[code]);
 const associations=await db.query('SELECT oe.outcome_code,oe.effect_code FROM public.outcome_effects oe JOIN public.outcomes o ON o.code=oe.outcome_code WHERE o.resolution_code=$1 ORDER BY oe.outcome_code,oe.sort_order',[code]);
 const byOutcome=new Map();
 for(const x of associations.rows){if(!byOutcome.has(x.outcome_code))byOutcome.set(x.outcome_code,[]);byOutcome.get(x.outcome_code).push(x.effect_code);}
 return {resolution:r.rows[0],outcomes:o.rows.map(x=>({...x,weight:x.weight===null?null:Number(x.weight),effects:byOutcome.get(x.code)??[]}))};
}
export async function storeResolution(db,input,existingCode=null,confirmed=false){
 const {resolution,outcomes}=validateResolution(input);
 if(existingCode!==null&&existingCode!==resolution.code)throw bad('Code de résolution non modifiable');
 return db.transaction(async client=>{
  await client.query('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE');
  const previousIllustrations=new Map();
  if(existingCode!==null){
   const locked=await client.query('SELECT code FROM public.resolutions WHERE code=$1 FOR UPDATE',[existingCode]);
   if(!locked.rowCount)throw Object.assign(Error('Résolution introuvable'),{status:404});
   if(!confirmed)throw conflict('Confirmez la modification de la résolution et de ses résultats');
   const old=await getResolution(client,existingCode);
   for(const row of old.outcomes)previousIllustrations.set(row.code,row.illustration_code);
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
   const {automatic_choice_code,...base}=resolution;
   await saveRecord(client,'resolutions',base);
   for(const row of outcomes)await client.query('INSERT INTO public.outcomes(code,resolution_code,face,weight,sort_order) VALUES($1,$2,$3,$4,$5)',[row.code,resolution.code,row.face,row.weight,row.sort_order]);
  }
  // Undefined means preserve existing associations for compatibility with earlier clients.
  // An explicit empty array removes the links, never the reusable effect definitions.
  for(const row of outcomes){
   if(row.effects===undefined)continue;
   if(row.effects.length){
    const found=await client.query('SELECT code FROM public.effects WHERE code=ANY($1::text[]) AND NOT archived',[row.effects]);
    if(found.rows.length!==row.effects.length)throw bad('Effet inconnu pour '+row.code);
   }
   await client.query('DELETE FROM public.outcome_effects WHERE outcome_code=$1',[row.code]);
   for(const [i,effect] of row.effects.entries())await client.query('INSERT INTO public.outcome_effects(outcome_code,effect_code,sort_order) VALUES($1,$2,$3)',[row.code,effect,i]);
  }
  for(const row of outcomes){
   if(row.next_resolution_code!==undefined){
   if(row.next_resolution_code!==null){const found=await client.query('SELECT code FROM public.resolutions WHERE code=$1',[row.next_resolution_code]);if(!found.rows.length)throw bad('Résolution secondaire inconnue');}
   await client.query('UPDATE public.outcomes SET next_resolution_code=$2 WHERE code=$1',[row.code,row.next_resolution_code]);
  }
   if(row.availability_condition_code!=null){const found=await client.query('SELECT code FROM public.conditions WHERE code=$1 AND NOT archived',[row.availability_condition_code]);if(!found.rows.length)throw bad('Condition de choix inconnue ou archivée');}
   for(const key of ['name_key','description_key','availability_condition_code'])if(Object.hasOwn(row,key))await client.query('UPDATE public.outcomes SET '+key+'=$2 WHERE code=$1',[row.code,row[key]??null]);
  }
  if(Object.hasOwn(resolution,'automatic_choice_code'))await client.query('UPDATE public.resolutions SET automatic_choice_code=$2 WHERE code=$1',[resolution.code,resolution.automatic_choice_code]);
  for(const row of outcomes){
   if(Object.hasOwn(row,'narrative_mode'))await client.query('UPDATE public.outcomes SET narrative_mode=$2 WHERE code=$1',[row.code,row.narrative_mode]);
   if(Object.hasOwn(row,'illustration_code')){
    if(row.illustration_code!=null){
     const found=await client.query('SELECT code,archived FROM public.event_illustrations WHERE code=$1 FOR SHARE',[row.illustration_code]);
     if(!found.rows.length)throw bad('Illustration inconnue : '+row.illustration_code);
     if(found.rows[0].archived&&previousIllustrations.get(row.code)!==row.illustration_code)throw bad('Illustration archivée : '+row.illustration_code);
    }
    await client.query('UPDATE public.outcomes SET illustration_code=$2 WHERE code=$1',[row.code,row.illustration_code]);
   }
  }
  await validateCascadeGraph(client,resolution.code);
  await validateChoiceFallbacks(client);
  await validateImmersiveResolutionGraphs(client);
  return getResolution(client,resolution.code);
 });
}

export const MAX_CASCADE_DEPTH=10;
export const MAX_CASCADE_EFFECTS=1000;
export async function validateCascadeGraph(db,root){
 const {rows}=await db.query('SELECT resolution_code,next_resolution_code FROM public.outcomes WHERE next_resolution_code IS NOT NULL');
 const edges=new Map();for(const row of rows){if(!edges.has(row.resolution_code))edges.set(row.resolution_code,[]);edges.get(row.resolution_code).push(row.next_resolution_code);}
 const memo=new Map(),visiting=new Set();
 function depth(code){if(visiting.has(code))throw bad('Cycle de résolutions');if(memo.has(code))return memo.get(code);visiting.add(code);if(visiting.size>MAX_CASCADE_DEPTH)throw bad('Cascade trop profonde');let n=1;for(const child of edges.get(code)??[])n=Math.max(n,1+depth(child));visiting.delete(code);if(n>MAX_CASCADE_DEPTH)throw bad('Cascade trop profonde');memo.set(code,n);return n;}
 depth(root);for(const code of edges.keys())depth(code);
}

 // A fallback must remain feasible without consuming resources or requiring conditions.
export async function validateChoiceFallbacks(db){
 const {rows}=await db.query("SELECT r.code AS resolution_code,r.method,r.automatic_choice_code,o.code AS outcome_code,o.next_resolution_code,o.availability_condition_code FROM public.resolutions r JOIN public.outcomes o ON o.resolution_code=r.code ORDER BY o.sort_order");
 const links=await db.query("SELECT oe.outcome_code,e.type,e.target,e.metric,e.value,e.modality,e.archived FROM public.outcome_effects oe JOIN public.effects e ON e.code=oe.effect_code");
 const plans=new Map(),effects=new Map();
 for(const row of rows){if(!plans.has(row.resolution_code))plans.set(row.resolution_code,{method:row.method,automaticChoice:row.automatic_choice_code,outcomes:[]});plans.get(row.resolution_code).outcomes.push(row);}
 for(const e of links.rows){if(!effects.has(e.outcome_code))effects.set(e.outcome_code,[]);effects.get(e.outcome_code).push(e);}
 const safeEffect=e=>!e.archived&&e.modality==='instant'&&e.type==='stat_delta'&&(e.value===0||(e.target==='all_characters'&&e.metric==='fatigue'&&Number.isSafeInteger(e.value)&&e.value<0));
 const memo=new Map();
 function safePlan(id,visited=new Set()){
  if(visited.has(id)||visited.size>=MAX_CASCADE_DEPTH)return false;
  if(memo.has(id))return memo.get(id);
  const plan=plans.get(id);if(!plan)return false;
  const next=new Set([...visited,id]);
  const safe=row=>!row.availability_condition_code&&(effects.get(row.outcome_code)??[]).every(safeEffect)&&(!row.next_resolution_code||safePlan(row.next_resolution_code,next));
  const result=plan.method==='choice'?plan.outcomes.some(row=>(plan.automaticChoice==null||row.outcome_code===plan.automaticChoice)&&safe(row)):plan.outcomes.every(safe);
  memo.set(id,result);return result;
 }
 for(const [id,plan] of plans)if(plan.method==='choice'&&!safePlan(id))throw bad('Aucune branche de secours sans coût ni condition : '+id);
}

/** Recheck published immersive graphs inside the same transaction as a resolution edit. */
export async function validateImmersiveResolutionGraphs(db){
 const {rows}=await db.query(`WITH RECURSIVE reachable(event_code,code) AS (
  SELECT code,resolution_code FROM public.events WHERE presentation_mode='immersive'
  UNION
  SELECT p.event_code,o.next_resolution_code FROM reachable p JOIN public.outcomes o ON o.resolution_code=p.code WHERE o.next_resolution_code IS NOT NULL
 )
 SELECT DISTINCT p.event_code,p.code FROM reachable p
 LEFT JOIN public.resolutions r ON r.code=p.code
 WHERE r.code IS NULL OR NOT EXISTS(SELECT 1 FROM public.outcomes o WHERE o.resolution_code=p.code)
 OR (r.method='choice' AND NOT EXISTS(SELECT 1 FROM public.outcomes o WHERE o.resolution_code=r.code AND o.code=r.automatic_choice_code AND o.availability_condition_code IS NULL AND o.narrative_mode='narrative'))`);
 if(rows.length)throw bad('Configuration immersive incompatible : '+rows[0].event_code+' / '+rows[0].code);
 const roots=await db.query("SELECT DISTINCT resolution_code FROM public.events WHERE presentation_mode='immersive'");
 for(const root of roots.rows)await validateCascadeGraph(db,root.resolution_code);
}
