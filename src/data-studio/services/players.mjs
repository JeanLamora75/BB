import {careerDiagnostic} from '../../player-lifecycle/career-diagnostic.mjs';
import {validatePortraitWrite} from './portrait-write-contract.mjs';
import {readPlayerPortrait} from './player-portraits.mjs';
import {loadSharedReferences,translationId} from '../../../scripts/shared-references.mjs';
import {readFile} from 'node:fs/promises';
import {thresholds,ranks} from '../../player-lifecycle/progression.mjs';
const root=new URL('../../../',import.meta.url);
const domains={races:'races',positions:'positions',skills:'skills',player_profiles:'profiles',injuries:'injuries'};
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const positive='age height_cm weight_kg ma st ag av'.split(' ');
const counters='xp reputation fatigue niggling_injuries matches_played touchdowns completions interceptions casualties mvp_awards knockouts kills catches ejections'.split(' ');
const numeric=[...positive,...counters,'value','salary','morale'];
const required=['first_name','gender','race_id','position_id','age','ma','st','ag','av','value'];
const optional=['last_name','nickname','birthplace_id','profile_id','portrait_path','portrait_config','injury_code','injury_until','height_cm','weight_kg','salary','morale'];
const editable=[...required,...optional,...counters,'status','player_type','skills'];
const statuses=['active','retired','dead'],types=['regular','mercenary','star_player','journeyman'];
const relation={race_id:'races',position_id:'positions',profile_id:'profiles',injury_code:'injuries'};
export async function playerCatalog(){
 const data=await loadSharedReferences(),out={};
 for(const [name,key] of Object.entries(domains)){
  const langs=Object.fromEntries(await Promise.all(['fr','en'].map(async l=>[l,JSON.parse(await readFile(new URL('locales/'+l+'/'+name+'.json',root),'utf8'))])));
  out[key]=data[name][key].map(e=>({...e,labels:Object.fromEntries(['fr','en'].map(l=>[l,langs[l][translationId(e.id)]?.name??e.id]))}));
 }
 out.career={thresholds:[...thresholds],ranks:[...ranks]};
 return out;
}
export function validatePlayer(input,catalog,{create=false}={}){
 if(!input||typeof input!=='object'||Array.isArray(input))fail('Fiche invalide');
 const out={};
 for(const [k,v] of Object.entries(input)){
  if(!editable.includes(k))fail('Champ non modifiable : '+k);
  if(v===null){if(!optional.includes(k))fail(k+' : valeur obligatoire');out[k]=null;continue;}
  if(numeric.includes(k)){
   if(!Number.isInteger(v)||v>2147483647||v< -2147483648||(positive.includes(k)&&v<=0)||(k!=='morale'&&!positive.includes(k)&&v<0))fail(k+' : entier hors limites');
  }else if(k==='skills'){
   if(!Array.isArray(v)||new Set(v).size!==v.length||v.some(x=>!catalog.skills.some(s=>s.id===x)))fail('skills : compétences inconnues ou doublons');
  }else if(k==='portrait_config'){
   if(typeof v!=='object'||Array.isArray(v))fail(k+' : objet JSON requis');
  }else{
   if(typeof v!=='string'||!v.trim())fail(k+' : texte requis');
   if(k==='status'&&!statuses.includes(v)||k==='player_type'&&!types.includes(v))fail(k+' : choix inconnu');
   if(k==='injury_until'&&!Number.isFinite(Date.parse(v)))fail(k+' : date invalide');
   if(relation[k]&&!catalog[relation[k]].some(e=>e.id===v))fail(k+' : référence inconnue');
  }
  out[k]=v;
 }
 if(create)for(const k of required)if(!Object.hasOwn(out,k))fail(k+' : obligatoire');
 return out;
}
function compatibility(p,c){
 if(p.profile_id&&!c.profiles.some(x=>x.id===p.profile_id&&x.race===p.race_id&&x.position===p.position_id))fail('profile_id : profil incompatible');
 // Profiles establish known combinations, but do not define an exhaustive eligibility rule.
}
const uuid=id=>{if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))fail('Identifiant invalide');return id;};
const projection="*, updated_at::text AS revision";
export async function getPlayer(db,id){const {rows}=await db.query('SELECT '+projection+' FROM public.players WHERE id=$1',[uuid(id)]);if(!rows.length)fail('Joueur introuvable',404);const c=await playerCatalog();const p=rows[0];return {...p,careerWarnings:careerDiagnostic(p,c.profiles.find(x=>x.id===p.profile_id),c.skills)};}
export async function savePlayer(db,input,id){
 const c=await playerCatalog();
 const {portraitDigest,...fields}=input??{};input=fields;
 const readPermanent=async path=>{const source=await readPlayerPortrait(path);if(typeof portraitDigest!=='string'||source.digest!==portraitDigest)fail('Portrait modifié ou non vérifié : nouvelle vérification requise',409);return source;};
 if(!id){const p=validatePlayer(input,c,{create:true});if(p.status&&p.status!=='active')fail('Créer un joueur actif avant de terminer sa carrière');compatibility(p,c);const config=await validatePortraitWrite(p,null,{normalize:true,readPermanent});if(Object.hasOwn(p,'portrait_config'))p.portrait_config=config;const keys=Object.keys(p);const {rows}=await db.query('INSERT INTO public.players ('+keys.join(',')+') VALUES ('+keys.map((_,i)=>'$'+(i+1)).join(',')+') RETURNING '+projection,keys.map(k=>k==='portrait_config'&&p[k]!==null?JSON.stringify(p[k]):p[k]));return rows[0];}
 const {revision,...values}=input??{};if(typeof revision!=='string'||!Number.isFinite(Date.parse(revision)))fail('Révision requise');
 const p=validatePlayer(values,c);if(!Object.keys(p).length)fail('Aucune modification');
 return db.transaction(async client=>{
  if(Object.hasOwn(p,'status')){
   const {rows:[before]}=await client.query('SELECT '+projection+' FROM public.players WHERE id=$1',[uuid(id)]);
   if(!before)fail('Joueur introuvable',404);
   if(before.revision!==revision)fail('Conflit concurrent : rechargez la fiche',409);
   if(p.status!==before.status){
    if(before.status!=='active'||p.status==='active')fail('Transition de carrière interdite');
    if(Object.keys(p).length!==1)fail('Enregistrez la fin de carrière séparément des autres modifications');
    await client.query('SELECT bb_game.end_player_career($1::uuid,$2::text,$3::timestamptz)',[id,p.status,revision]);
    const {rows:[ended]}=await client.query('SELECT '+projection+' FROM public.players WHERE id=$1',[id]);return ended;
   }
   delete p.status;
   if(!Object.keys(p).length)return before;
  }
  const {rows}=await client.query('SELECT '+projection+' FROM public.players WHERE id=$1 FOR UPDATE',[uuid(id)]);
  if(!rows.length)fail('Joueur introuvable',404);
  if(rows[0].revision!==revision)fail('Conflit concurrent : rechargez la fiche',409);
  const current={...rows[0],...p};compatibility(current,c);const config=await validatePortraitWrite(current,rows[0],{normalize:Object.hasOwn(p,'portrait_config'),readPermanent});if(Object.hasOwn(p,'portrait_config'))p.portrait_config=config;const keys=Object.keys(p);
  const result=await client.query('UPDATE public.players SET '+keys.map((k,i)=>k+'=$'+(i+1)).join(',')+' WHERE id=$'+(keys.length+1)+' RETURNING '+projection,[...keys.map(k=>k==='portrait_config'&&p[k]!==null?JSON.stringify(p[k]):p[k]),id]);
  return result.rows[0];
 });
}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export async function listPlayers(db,params){
 const c=await playerCatalog(),args=[],where=[];const param=v=>'$'+args.push(v);
 const q=params.get('q')?.trim();if(q){
  const n=norm(q);const races=c.races.filter(x=>Object.values(x.labels).some(v=>norm(v).includes(n))||norm(x.id).includes(n)).map(x=>x.id);
  const posts=c.positions.filter(x=>Object.values(x.labels).some(v=>norm(v).includes(n))||norm(x.id).includes(n)).map(x=>x.id);
  where.push("(strpos(lower(translate(normalize(concat_ws(' ',first_name,last_name,nickname),NFD), U&'\\0300\\0301\\0302\\0303\\0308\\0327\\030A\\0304\\0306\\030C','')), "+param(n)+")>0 OR race_id=ANY("+param(races)+"::text[]) OR position_id=ANY("+param(posts)+"::text[]))");
 }
 for(const k of [...Object.keys(relation),'status','gender','player_type','birthplace_id'])if(params.get(k))where.push(k+'='+param(params.get(k)));
 const {rows:[schema]}=await db.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='players' AND column_name='club_id') AS linked");
 const clubId=schema.linked?'club_id':'NULL::uuid';
 const clubName=schema.linked?'(SELECT c.name FROM bb_game.clubs c WHERE c.id=players.club_id)':'NULL::text';
 const situationLabel="CASE WHEN status='retired' THEN 'Retraité' WHEN status='dead' THEN 'Décédé' WHEN player_type='mercenary' THEN 'Mercenaire' WHEN "+clubId+" IS NULL THEN 'Libre' ELSE COALESCE("+clubName+",'Club inconnu') END";
 const experienceRank=params.get('experience');
 if(experienceRank){const i=ranks.indexOf(experienceRank);if(i<0)fail('Niveau d’expérience invalide');where.push('xp>='+param(i===0?0:thresholds[i-1]));if(i<thresholds.length)where.push('xp<'+param(thresholds[i]));}
 const situation=params.get('situation');
 const situations={mercenary:"(status='active' AND player_type='mercenary')",free:"(status='active' AND player_type IS DISTINCT FROM 'mercenary' AND "+clubId+" IS NULL)",club:"(status='active' AND player_type IS DISTINCT FROM 'mercenary' AND "+clubId+" IS NOT NULL)",retired:"status='retired'",dead:"status='dead'"};
 if(situation){if(!Object.hasOwn(situations,situation))fail('Situation sportive invalide');where.push(situations[situation]);}
 for(const k of numeric)for(const [suffix,op] of [['min','>='],['max','<=']]){const v=params.get(k+'_'+suffix);if(v!==null&&v!==''){if(!/^-?\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Math.abs(Number(v))>2147483647)fail('Filtre numérique invalide');where.push(k+op+param(Number(v)));}}
 const skills=params.getAll('skill');if(skills.length)where.push('skills @> '+param(skills)+'::text[]');
 if(params.get('portrait')==='yes')where.push('(portrait_path IS NOT NULL OR portrait_config IS NOT NULL)');if(params.get('portrait')==='no')where.push('(portrait_path IS NULL AND portrait_config IS NULL)');
 const limit=Number(params.get('limit')??25),page=Number(params.get('page')??1);if(![25,50,100].includes(limit)||!Number.isSafeInteger(page)||page<1||page>1000000)fail('Pagination invalide');
 const sorts=['first_name','last_name','race_id','position_id','status','id','created_at','updated_at','club_situation',...numeric];const sort=params.get('sort')??'first_name';if(!sorts.includes(sort))fail('Tri invalide');const dir=params.get('dir')==='desc'?'DESC':'ASC';
 const clause=where.length?' WHERE '+where.join(' AND '):'';
 const total=await db.query('SELECT count(*)::int AS total FROM public.players'+clause,args);
 const counts=await db.query("SELECT count(*)::int AS total,count(*) FILTER(WHERE status='active')::int AS active,count(*) FILTER(WHERE status='retired')::int AS retired,count(*) FILTER(WHERE status='dead')::int AS dead FROM public.players");
 const tail=' FROM public.players'+clause+' ORDER BY '+sort+' '+dir+' NULLS LAST,id LIMIT '+param(limit)+' OFFSET '+param((page-1)*limit);
 const readRows=label=>db.query('SELECT '+projection+', '+label+' AS club_situation'+tail,args);
 let rows;
 try{rows=await readRows(situationLabel);}catch(error){
  if(!schema.linked||!['42501','42P01','3F000'].includes(error.code))throw error;
  rows=await readRows("CASE WHEN status='retired' THEN 'Retraité' WHEN status='dead' THEN 'Décédé' WHEN player_type='mercenary' THEN 'Mercenaire' WHEN club_id IS NULL THEN 'Libre' ELSE 'En club' END");
 }
 return {rows:rows.rows,total:total.rows[0].total,counts:counts.rows[0],page,limit};
}
