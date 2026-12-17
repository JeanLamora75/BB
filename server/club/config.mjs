import {randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';

// CLUB01/02: caps are invariants, not administrative defaults.
const caps = Object.freeze({human:{lineman:16,thrower:2,catcher:4,blitzer:4},elf:{lineman:16,thrower:2,catcher:4},dwarf:{blocker:16,runner:2,blitzer:2},orc:{lineman:16,thrower:2,blitzer:4}});
const resources = ['treasury','fanFactor','reputation','staff','facilities','inventory','equipment'];
const profiles = JSON.parse(readFileSync(new URL('../../data/references/player_profiles.json',import.meta.url),'utf8')).profiles;
export function defaultClubConfig(){
 return {resources:{treasury:100000,fanFactor:null,reputation:null,staff:null,facilities:null,inventory:null,equipment:null},size:16,malePercent:100,creationCost:0,monoracial:true,destinationTypes:['village'],races:Object.fromEntries(Object.entries(caps).map(([race,positions])=>[race,Object.fromEntries(Object.entries(positions).map(([position,max])=>[position,{min:1,max}]))]))};
}
const record = v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys = (v,expected)=>record(v)&&Object.keys(v).length===expected.length&&expected.every(k=>Object.hasOwn(v,k));
const check=(condition,message)=>{if(!condition)throw Object.assign(new Error(message),{status:400});};
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;

// Enumerate vectors, not ordered rosters: each composition has equal probability.
export function validCompositions(positions,size){
 const entries=Object.entries(positions), result=[];
 const visit=(index,remaining,current)=>{
  if(index===entries.length){if(remaining===0)result.push({...current});return;}
  const [position,{min,max}]=entries[index];
  for(let n=min;n<=Math.min(max,remaining);n++)visit(index+1,remaining-n,{...current,[position]:n});
 };
 visit(0,size,{});return result;
}
export function validateClubConfig(value){
 check(keys(value,['resources','size','malePercent','creationCost','monoracial','destinationTypes','races']),'Configuration incomplète ou champ inconnu');
 check(keys(value.resources,resources)&&int(value.resources.treasury,0,2147483647),'Trésorerie entière positive ou nulle requise');
 check(resources.slice(1).every(k=>value.resources[k]===null),'Ressources non encore définies par le contrat');
 check(value.size===16&&value.malePercent===100&&value.creationCost===0&&value.monoracial===true,'Effectif initial : 16 joueurs masculins, monoraciaux et gratuits');
 check(Array.isArray(value.destinationTypes)&&value.destinationTypes.length===1&&value.destinationTypes[0]==='village','Seuls les villages sont admissibles');
 check(keys(value.races,Object.keys(caps)),'Les quatre races doivent rester disponibles');
 for(const [race,limits] of Object.entries(caps)){
  const positions=value.races[race];
  check(keys(positions,Object.keys(limits)),`Postes initiaux invalides : ${race}`);
  for(const [position,cap] of Object.entries(limits)){
   const p=positions[position];
   check(profiles.some(p=>p.race===race&&p.position===position),`Profil inconnu : ${race}/${position}`);
   check(keys(p,['min','max'])&&int(p.min,1,cap)&&int(p.max,p.min,cap),`Minima/plafonds invalides : ${race}/${position}`);
  }
  check(validCompositions(positions,value.size).length>0,`Aucune composition valide : ${race}`);
 }
 return structuredClone(value);
}
export function drawClubComposition(config,race,choose=randomInt){
 const valid=validateClubConfig(config);
 check(Object.hasOwn(valid.races,race),'Race non admissible');
 const compositions=validCompositions(valid.races[race],valid.size);
 const index=choose(compositions.length);
 check(int(index,0,compositions.length-1),'Tirage invalide');
 return compositions[index];
}
export async function readClubConfig(db){
 const {rows:[row]}=await db.query('SELECT parameters, modified_at FROM bb_game.club_initialization_config WHERE singleton=true');
 if(!row)throw Error('Configuration initiale indisponible');
 return {parameters:validateClubConfig(row.parameters),modifiedAt:row.modified_at};
}
export async function writeClubConfig(db,value){
 const parameters=validateClubConfig(value);
 const {rows:[row]}=await db.query('UPDATE bb_game.club_initialization_config SET parameters=$1, modified_at=clock_timestamp() WHERE singleton=true RETURNING parameters,modified_at',[JSON.stringify(parameters)]);
 if(!row)throw Error('Configuration initiale indisponible');
 return {parameters:validateClubConfig(row.parameters),modifiedAt:row.modified_at};
}
