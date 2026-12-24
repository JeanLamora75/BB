import {createHash,randomUUID,randomInt} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {loadSharedReferences} from '../../../scripts/shared-references.mjs';
import {portraitGeneration} from './portrait-generation.mjs';
import {validatePortraitWrite} from './portrait-write-contract.mjs';

import {generateSyntheticCareer} from '../../player-lifecycle/synthetic-career.mjs';
import {ranks} from '../../player-lifecycle/progression.mjs';

const root=new URL('../../../',import.meta.url);
const fail=code=>{throw Object.assign(Error(code),{code,status:400});};
const check=(condition,code)=>{if(!condition)fail(code);};
const freeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;};
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const text=v=>typeof v==='string'&&v.trim().length>0&&!v.includes('\u0000');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const validNames=items=>Array.isArray(items)&&items.length>0&&items.every(text)&&new Set(items).size===items.length;
const random=()=>randomInt(0,2**48-1)/(2**48-1);
const draw=rng=>{const v=rng();check(Number.isFinite(v)&&v>=0&&v<1,'INVALID_RANDOM');return v;};
const pick=(items,rng)=>items[Math.floor(draw(rng)*items.length)];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

export async function loadGenerationSnapshot(db,raceId){
 const refs=await loadSharedReferences();
 const race=refs.races.races.find(r=>r.id===raceId);
 check(race,'INVALID_RACE');
 const names=JSON.parse(await readFile(new URL('data/references/names/'+race.id+'.json',root),'utf8'));
 check(names.schemaVersion===1&&names.race===race.id&&validNames(names.firstNames?.male)&&validNames(names.firstNames?.female)&&validNames(names.lastNames),'INVALID_NAMES');
 const profiles=refs.player_profiles.profiles.filter(p=>p.race===race.id);
 check(new Set(profiles.map(p=>p.position)).size===profiles.length&&profiles.every(p=>['ma','st','ag','av'].every(k=>integer(p[k],1,2147483647))&&integer(p.cost,0,2147483647)),'INVALID_PROFILE');
 for(const m of Object.values(race.morphology))for(const range of Object.values(m))check(Object.values(range).every(v=>integer(v,1,2147483647)),'INVALID_MORPHOLOGY');
 const {rows}=await db.query('SELECT id FROM public.destinations ORDER BY id');
 const destinations=rows.map(r=>r.id);
 check(validNames(destinations),'INVALID_DESTINATIONS');
 const career=JSON.parse(await readFile(new URL('data/references/player_career.json',root),'utf8'));
 const snapshot={race,names,profiles,destinations,positions:refs.positions.positions,skills:refs.skills.skills,career};
 return freeze({...snapshot,revision:digest(snapshot)});
}

export function planRatio(quantity,malePercent,{limit=1000}={}){
 check(integer(limit,1,1000000)&&integer(quantity,1,limit),'INVALID_QUANTITY');
 check(integer(malePercent,0,100),'INVALID_RATIO');
 const male=Math.round(quantity*malePercent/100);
 return {male,female:quantity-male,requiresConfirmation:male*100!==quantity*malePercent};
}

export function drawMorphology(m,rng=random){
 const {min:a,mean:b,max:c}=m.height_cm;
 const u=draw(rng);
 const height=a===c?a:u<(b-a)/(c-a)?a+Math.sqrt(u*(c-a)*(b-a)):c-Math.sqrt((1-u)*(c-a)*(c-b));
 const h=clamp(Math.round(height),a,c);
 const w=m.weight_kg;
 const base=h===b?w.mean:h<b?w.min+(w.mean-w.min)*(h-a)/(b-a):w.mean+(w.max-w.mean)*(h-b)/(c-b);
 return {height_cm:h,weight_kg:clamp(Math.round(base*(.9+.2*draw(rng))),w.min,w.max)};
}

const codes=new Set(['NOT_HOMOLOGATED','CATALOGUE_UNAVAILABLE','NO_COMPATIBLE_CONFIGURATION','HISTORICAL_REFERENCE_UNAVAILABLE','PORTRAIT_GENERATOR_UNAVAILABLE','PORTRAIT_VALIDATOR_UNAVAILABLE','COMPOSITION_FAILED']);
const diagnostic=e=>codes.has(e?.code??e?.message)?(e.code??e.message):'PORTRAIT_GENERATOR_UNAVAILABLE';
function productionPortrait(){
 const catalogues=new Map();
 return async(race,gender)=>{
  try{
   const key=race+'/'+gender;
   if(!catalogues.has(key))catalogues.set(key,portraitGeneration('catalogue',{race,gender}));
   const c=await catalogues.get(key);
   if(c?.catalogue?.speciesId!==race||c?.catalogue?.gender!==gender||c.experimental!==false)fail('INVALID_GRAPHIC_IDENTITY');
   if(!c.generationAllowed||c.catalogue.status!=='homologated')return {config:null,diagnostic:c.catalogue.status==='unavailable'?'CATALOGUE_UNAVAILABLE':'NOT_HOMOLOGATED'};
   const result=await portraitGeneration('generate',{race,gender,existing:false,replace:false});
   const config=result.config;
   if(config?.generation?.mode!=='production'||config?.identity?.speciesId!==race||config?.identity?.gender!==gender||config?.identity?.appearanceRevision!==1)fail('INVALID_GRAPHIC_IDENTITY');
   const validated=await validatePortraitWrite({race_id:race,gender,portrait_config:config,portrait_path:null},null,{normalize:false});
   check(validated?.generation?.mode==='production','INVALID_GRAPHIC_IDENTITY');
   return {config:validated};
  }catch(e){return {config:null,diagnostic:diagnostic(e)};}
 };
}
async function resolvePortrait(p,portrait,validate=validatePortraitWrite){
 try{
  const result=await portrait(p.race_id,p.gender);
  if(result?.config!=null){
   const c=result.config;
   if(c.generation?.mode==='production'&&c.identity?.speciesId===p.race_id&&c.identity?.gender===p.gender&&c.identity?.appearanceRevision===1){
    // Even injected test adapters cannot bypass the production write validator.
    const validated=await validate({...p,portrait_config:c,portrait_path:null},null,{normalize:false});
    if(validated?.generation?.mode==='production')return {config:validated};
   }
   return {config:null,diagnostic:'NOT_HOMOLOGATED'};
  }
  return {config:null,diagnostic:diagnostic({code:result?.diagnostic})};
 }catch(e){return {config:null,diagnostic:diagnostic(e)};}
}

export async function generatePlayerBatch(snapshot,input,{random:rng=random,limit=1000,portrait=productionPortrait(),validate=validatePortraitWrite,portraitConcurrency=1}={}){
 check(input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).every(k=>['race','position','quantity','malePercent','confirmedMale','careerRank'].includes(k)),'INVALID_REQUEST');
 check(snapshot.race.id===input.race,'INVALID_RACE');
 check(input.careerRank===undefined||input.careerRank==='random'||ranks.includes(input.careerRank),'INVALID_CAREER_RANK');
 const ratio=planRatio(input.quantity,input.malePercent,{limit});
 check(!ratio.requiresConfirmation||input.confirmedMale===ratio.male,'RATIO_CONFIRMATION_REQUIRED');
 check(input.confirmedMale===undefined||input.confirmedMale===ratio.male,'INVALID_RATIO_CONFIRMATION');
 const profile=snapshot.profiles.find(p=>p.position===input.position);
 check(profile,'PROFILE_UNAVAILABLE');
 const genders=[...Array(ratio.male).fill('male'),...Array(ratio.female).fill('female')];
 for(let i=genders.length-1;i>0;i--){const j=Math.floor(draw(rng)*(i+1));[genders[i],genders[j]]=[genders[j],genders[i]];}
 check(Number.isSafeInteger(portraitConcurrency)&&portraitConcurrency>=1&&portraitConcurrency<=32,'INVALID_CONCURRENCY');
 const players=[],diagnostics=[];
 // Keep business RNG draws and presentation order identical. Only the
 // internal portrait I/O is concurrent, in finite windows.
 const makePlayer=gender=>{
  const p={id:randomUUID(),team_id:null,first_name:pick(snapshot.names.firstNames[gender],rng),race_id:input.race,position_id:input.position,gender,status:'active',player_type:'regular',last_name:pick(snapshot.names.lastNames,rng),nickname:null,birthplace_id:pick(snapshot.destinations,rng),profile_id:profile.id,portrait_path:null,injury_code:null,age:20+Math.floor(draw(rng)*6),ma:profile.ma,st:profile.st,ag:profile.ag,av:profile.av,value:profile.cost,...drawMorphology(snapshot.race.morphology[gender],rng),morale:100,salary:null,xp:0,reputation:0,fatigue:0,niggling_injuries:0,matches_played:0,touchdowns:0,completions:0,interceptions:0,casualties:0,mvp_awards:0,knockouts:0,kills:0,catches:0,ejections:0,skills:[...profile.skills],portrait_config:null,is_captain:false,injury_until:null};
  p.progression={applied:[],pending:[]};
  if(input.careerRank!==undefined)Object.assign(p,generateSyntheticCareer(profile,snapshot.skills,snapshot.career,{rank:input.careerRank==='random'?undefined:input.careerRank,rng}));
  return p;
 };
 for(let offset=0;offset<genders.length;offset+=portraitConcurrency){
  const window=genders.slice(offset,offset+portraitConcurrency).map(makePlayer);
  const results=await Promise.all(window.map(p=>resolvePortrait(p,portrait,validate)));
  for(let i=0;i<window.length;i++){
   const p=window[i],result=results[i];
   p.portrait_config=result.config;
   if(result.config===null)diagnostics.push({id:p.id,code:result.diagnostic});
   players.push(p);
  }
 }
 // SQL assigns both timestamps only at insertion; the frozen draft contains all other columns.
 return freeze({id:randomUUID(),referenceRevision:snapshot.revision,ratio:{male:ratio.male,female:ratio.female},players,diagnostics,portraitsPending:diagnostics.length});
}

export async function refreshGeneratedPortrait(player){
 check(player&&player.portrait_config==null&&player.portrait_path==null,'EXISTING_PORTRAIT');
 return freeze(await resolvePortrait(player,productionPortrait()));
}
