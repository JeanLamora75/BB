import {worldPopulationCoverage} from './world-population.mjs';
import {readPopulationProfiles,validateProfiles} from './world-population-profiles.mjs';
import {populationNameAvailability} from './world-population-names.mjs';
import {readClubConfig} from '../../../server/club/config.mjs';
import {randomInt} from 'node:crypto';
const mandatory=new Set(['stadium','tavern']);
const bad=message=>{throw Object.assign(Error(message),{status:400});};
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function drawObjective(rule,required=false,draw=randomInt){
 if(!count(rule?.min)||!count(rule?.max)||rule.max<rule.min||!count(rule?.probability)||rule.probability>100)bad('Objectif invalide');
 if(required&&(rule.min<1||rule.probability!==100))bad('Socle obligatoire non respecté');
 if(rule.probability===0||rule.probability<100&&draw(100)>=rule.probability)return 0;
 const span=rule.max-rule.min;
 // randomInt supports ranges below 2^48; larger safe integer ranges use rejection sampling.
 if(span===0)return rule.min;
 if(span<2**48-1)return rule.min+draw(span+1);
 const limit=BigInt(span)+1n,space=1n<<53n,cutoff=space-space%limit;
 let sample;do{sample=(BigInt(draw(2**26))<<27n)|BigInt(draw(2**27));}while(sample>=cutoff);
 return rule.min+Number(sample%limit);
}
export function simulateLocality(locality,profile,{draw=randomInt}={}){
 const places={};
 for(const [type,rule] of Object.entries(profile.places)){
  const existing=locality.places?.[type]??0;if(!count(existing))bad('Quantité existante invalide');
  const target=drawObjective(rule,mandatory.has(type),draw);
  places[type]={existing,target,missing:Math.max(0,target-existing)};
 }
 for(const type of mandatory)if(!Object.hasOwn(places,type))bad('Type obligatoire absent : '+type);
 const existing=locality.bots??0;if(!count(existing))bad('Nombre de BOT invalide');
 const target=drawObjective({...profile.bots,probability:100},true,draw);
 return {id:locality.id,places,bots:{existing,target,missing:Math.max(0,target-existing)},powerProfile:profile.bots.powerProfile,raceWeights:{...profile.bots.raceWeights}};
}
export function summarizeSimulation(localities,rosterSize){
 if(!count(rosterSize)||rosterSize===0)bad('Taille effectif invalide');
 const totals={localities:localities.length,places:{},bots:0,players:0};
 for(const row of localities){
  for(const [type,v] of Object.entries(row.places))totals.places[type]=(totals.places[type]??0)+v.missing;
  totals.bots+=row.bots.missing;
 }
 totals.players=totals.bots*rosterSize;
 if(!Number.isSafeInteger(totals.players)||Object.values(totals.places).some(n=>!Number.isSafeInteger(n)))bad('Volume total non représentable');
 return totals;
}

export const populationModes=Object.freeze(['initialization','complement','enrichment']);
export function simulatePopulation(localities,profile,{mode='complement',overrides={},rosterSize,draw=randomInt}={}){
 if(!populationModes.includes(mode))bad('Mode de peuplement inconnu');
 if(!Array.isArray(localities)||!overrides||typeof overrides!=='object'||Array.isArray(overrides))bad('Sélection ou dérogations invalides');
 const ids=new Set(localities.map(r=>r.id));
 if(ids.size!==localities.length||Object.keys(overrides).some(id=>!ids.has(id)))bad('Localités ou dérogations inconnues');
 const proposals=[],excluded=[];
 for(const locality of localities){
  const existingPlaces=Object.values(locality.places??{}).some(n=>n>0);
  if(mode==='initialization'&&(existingPlaces||(locality.botClubs??locality.bots??0)>0||(locality.humanClubs??0)>0)){excluded.push({id:locality.id,reason:'Localité déjà peuplée'});continue;}
  const effective=Object.hasOwn(overrides,locality.id)?overrides[locality.id]:profile;
  const row=simulateLocality(locality,effective,{draw});
  if(mode==='enrichment'){
   for(const [type,v] of Object.entries(row.places)){
    const addition=v.target;
    v.target=Math.max(mandatory.has(type)?1:0,v.existing+addition);
    if(!count(v.target))bad('Objectif non représentable');
    v.missing=v.target-v.existing;
   }
   row.bots.target=Math.max(1,row.bots.existing+row.bots.target);
   if(!count(row.bots.target))bad('Objectif BOT non représentable');
   row.bots.missing=row.bots.target-row.bots.existing;
  }
  proposals.push(row);
 }
 return {mode,localities:proposals,excluded,totals:summarizeSimulation(proposals,rosterSize)};
}

export function planNameReserves(simulation,availability,{draw=randomInt}={}){
 const remaining=new Map(availability.libraries.map(x=>[x.id,x.available]));
 const demand={},shortages={},races={},anomalies=[];
 const reserve=(id,quantity)=>{demand[id]=(demand[id]??0)+quantity;const stock=remaining.get(id)??0,taken=Math.min(stock,quantity);remaining.set(id,stock-taken);return quantity-taken;};
 const localities=simulation.localities.map(row=>{
  const missingNames={};
  for(const [type,v] of Object.entries(row.places)){
   const id='establishments/'+type,n=reserve(id,v.missing);
   if(n){missingNames[id]=n;shortages[id]=(shortages[id]??0)+n;}
  }
  const weights=Object.entries(row.raceWeights).filter(([,w])=>w>0);
  const total=weights.reduce((n,[,w])=>n+w,0);
  if(!Number.isSafeInteger(total)||total<=0||weights.some(([,w])=>!Number.isSafeInteger(w)))bad('Pondération raciale invalide');
  // Allocate integer counts by weighted quotas; randomize only the remaining fractional seats.
  const quantity=row.bots.missing,allocation={};
  let assigned=0;const fractions=[];
  for(const [race,w] of weights){const product=BigInt(quantity)*BigInt(w),base=Number(product/BigInt(total));allocation[race]=base;assigned+=base;fractions.push([race,Number(product%BigInt(total))]);}
  while(assigned<quantity){const sum=fractions.reduce((n,[,w])=>n+BigInt(w),0n);if(sum<=0n)bad('Répartition raciale invalide');let pick;if(sum<2n**48n)pick=BigInt(draw(Number(sum)));else{const space=1n<<BigInt(sum.toString(2).length);do{pick=0n;for(let bits=sum.toString(2).length;bits>0;){const n=Math.min(bits,26);pick=(pick<<BigInt(n))|BigInt(draw(2**n));bits-=n;}}while(pick>=sum);}
   for(const f of fractions){if(pick<BigInt(f[1])){allocation[f[0]]++;f[1]=0;assigned++;break;}pick-=BigInt(f[1]);}
  }
  for(const [race,n] of Object.entries(allocation)){races[race]=(races[race]??0)+n;const id='teams/'+race;const deficit=reserve(id,n);if(deficit){const genericDeficit=reserve('teams/generic',deficit);if(genericDeficit){missingNames[id]=genericDeficit;shortages[id]=(shortages[id]??0)+genericDeficit;}}}
  return {...row,raceAllocation:allocation,missingNames};
 });
 if(availability.unresolved)anomalies.push('Noms anglais de lieux non résolus : '+availability.unresolved);
 return {...simulation,localities,reserves:{demand,remaining:Object.fromEntries(remaining),shortages,races,anomalies,ready:!availability.unresolved&&!Object.keys(shortages).length}};
}

export async function previewWorldPopulation(db,input){
 if(!Array.isArray(input?.ids)||!input.ids.length||new Set(input.ids).size!==input.ids.length)bad('Sélection de localités requise');
 const [coverage,profiles,availability,config,places,clubs]=await Promise.all([
 worldPopulationCoverage(db),readPopulationProfiles(),populationNameAvailability(db),readClubConfig(db),
 db.query('SELECT destination_id,place_type_code,count(*)::int AS quantity FROM public.places GROUP BY 1,2'),
 db.query('SELECT home_destination_id,count(*) FILTER (WHERE manager_id IS NOT NULL)::int AS humans FROM bb_game.clubs GROUP BY 1')]);
 const profile=profiles.population.find(p=>p.id===input.profileId);if(!profile)bad('Profil inconnu');
 const overrides=input.overrides??{};if(typeof overrides!=='object'||Array.isArray(overrides))bad('Dérogations invalides');
 for(const p of Object.values(overrides))validateProfiles('population',[p],profiles.power.map(x=>x.id));
 const byId=new Map(coverage.localities.map(r=>[r.id,{id:r.id,name:r.american_name,bots:r.bots,botClubs:r.botClubs,places:{},humanClubs:0}]));
 for(const r of places.rows){const l=byId.get(r.destination_id);if(l)l.places[r.place_type_code]=r.quantity;}
 for(const r of clubs.rows){const l=byId.get(r.home_destination_id);if(l)l.humanClubs=r.humans;}
 const selected=input.ids.map(id=>{const l=byId.get(id);if(!l)bad('Localité inconnue');return l;});
 const result=planNameReserves(simulatePopulation(selected,profile,{mode:input.mode,overrides,rosterSize:config.parameters.size}),availability);
 return {...result,localities:result.localities.map(r=>({...r,name:byId.get(r.id).name})),excluded:result.excluded.map(r=>({...r,name:byId.get(r.id).name}))};
}
