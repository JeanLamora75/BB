import {prepareClubRoster} from '../../../server/club/roster.mjs';
import {loadGenerationSnapshot} from './player-generation.mjs';
import {readPopulationProfiles} from './world-population-profiles.mjs';
import {readFile} from 'node:fs/promises';
import {buildClubIdentity,selectClubName,normalizeClubName} from '../../../server/club/initialization.mjs';
import {listNames} from './world-population-names.mjs';
import {readClubConfig} from '../../../server/club/config.mjs';
export function createBotIdentityFactory(lists,existing,banners,config){
 const names=new Map(lists.map(l=>[l.id,l.names]));
 const used=existing.filter(n=>typeof n==='string');
 const factory=(destinationId,race)=>{
  if(!/^BB-D[0-9]{4,10}$/.test(destinationId)||!Object.hasOwn(config.races,race))throw Object.assign(Error('Localité ou race invalide'),{status:400});
  const name=selectClubName(names.get('teams/'+race)??[],names.get('teams/generic')??[],used);
  const identity=buildClubIdentity(name,banners,{bot:true});
  used.push(name);
  return {...identity,race,homeDestinationId:destinationId,currentDestinationId:destinationId,treasury:config.resources.treasury,excluded:false,locked:false};
 };
 factory.claim=name=>{if(used.some(n=>normalizeClubName(n)===normalizeClubName(name)))return false;used.push(name);return true;};
 factory.release=name=>{const i=used.findIndex(n=>normalizeClubName(n)===normalizeClubName(name));if(i>=0)used.splice(i,1);};
 return factory;
}
export async function loadBotIdentityFactory(db){
 const [lists,clubs,banners,config]=await Promise.all([listNames(),db.query("SELECT name FROM bb_game.clubs UNION SELECT identity->>'name' FROM bb_game.club_initializations WHERE identity->>'name' IS NOT NULL"),readFile(new URL('../../../assets/teams/banners/catalogue.json',import.meta.url),'utf8'),readClubConfig(db)]);
 return createBotIdentityFactory(lists,clubs.rows.map(r=>r.name),JSON.parse(banners),config.parameters);
}

export async function assembleBotProposals(simulation,{identity,config,powerProfiles,prepare=prepareClubRoster,loadSnapshot,db}){
 const proposals=[],shortages=[],ids=new Set(),snapshots=new Map();
 const snapshot=async(database,race)=>{if(!snapshots.has(race))snapshots.set(race,Promise.resolve().then(()=>loadSnapshot(database,race)));return snapshots.get(race);};
 for(const locality of simulation.localities){
  const power=powerProfiles.find(p=>p.id===locality.powerProfile);
  if(!power||power.malePercent!==config.malePercent)throw Object.assign(Error('Profil de puissance incompatible avec la composition existante'),{status:409});
  const allocation=Object.entries(locality.raceAllocation??{});
  if(allocation.some(([race,n])=>!Object.hasOwn(config.races,race)||!Number.isSafeInteger(n)||n<0)||allocation.reduce((sum,[,n])=>sum+n,0)!==locality.bots.missing)throw Error('Répartition BOT invalide');
  for(const [race,quantity] of allocation){
   for(let i=0;i<quantity;i++){
    let club;
    try{club=identity(locality.id,race);}catch(e){if(e.status!==503)throw e;shortages.push({localityId:locality.id,race,quantity:quantity-i,reason:e.message});break;}
    const roster=await prepare(config,race,{db,loadSnapshot:snapshot,careerRank:power.careerRank==='none'?undefined:power.careerRank});
    if(roster.players.length!==config.size||roster.players.some(p=>p.race_id!==race||ids.has(p.id))||new Set(roster.players.map(p=>p.id)).size!==config.size)throw Error('Effectif BOT invalide');
    for(const player of roster.players)ids.add(player.id);
    proposals.push({...club,localityName:locality.name??locality.id,powerProfile:power.id,composition:roster.composition,referenceRevision:roster.referenceRevision,players:roster.players,portraitStatus:'pending'});
   }
  }
 }
 return {proposals,shortages,total:proposals.length,players:ids.size};
}
export async function preparePopulationBots(db,simulation){
 const [identity,config,profiles]=await Promise.all([loadBotIdentityFactory(db),readClubConfig(db),readPopulationProfiles()]);
 return {...await assembleBotProposals(simulation,{identity,config:config.parameters,powerProfiles:profiles.power,loadSnapshot:loadGenerationSnapshot,db}),identity,config:config.parameters,powerProfiles:profiles.power};
}

export async function actOnBotProposal(db,prepared,id,input){
 const club=prepared.proposals.find(p=>p.clubId===id);if(!club)throw Object.assign(Error('Club inconnu'),{status:404});
 const fail=message=>{throw Object.assign(Error(message),{status:409});};
 const action=input.action;
 if(action==='exclude'){if(!club.excluded){prepared.identity.release(club.name);club.excluded=true;}return club;}
 if(action==='restore'){if(club.excluded){if(!prepared.identity.claim(club.name))fail('Nom déjà repris');club.excluded=false;}return club;}
 if(action==='unlock'){club.locked=false;return club;}
 if(club.excluded)fail('Restaurer le club');
 if(action==='rename'){
  const name=typeof input.name==='string'?input.name.trim():'';
  if(!name||!normalizeClubName(name)||/[\p{Cc}]/u.test(name))fail('Nom invalide');
  if(normalizeClubName(name)!==normalizeClubName(club.name)){if(!prepared.identity.claim(name))fail('Nom déjà utilisé');prepared.identity.release(club.name);}
  club.name=name;club.shortName=name.replace(/[^a-z0-9]/gi,'').slice(0,3).toUpperCase();club.locked=true;return club;
 }
 if(club.locked)fail('Déverrouiller le club');
 if(action==='name'){const identity=prepared.identity(club.homeDestinationId,club.race);prepared.identity.release(club.name);club.name=identity.name;club.shortName=identity.shortName;return club;}
 if(action==='roster'||action==='race'){
  const race=action==='race'?input.race:club.race;
  if(!Object.hasOwn(prepared.config.races,race))fail('Race invalide');
  const power=prepared.powerProfiles.find(p=>p.id===club.powerProfile);
  if(!power)fail('Profil sportif inconnu');
  const roster=await prepareClubRoster(prepared.config,race,{db,careerRank:power.careerRank==='none'?undefined:power.careerRank});
  const otherIds=new Set(prepared.proposals.filter(p=>p!==club).flatMap(p=>p.players.map(v=>v.id)));
  if(roster.players.some(v=>otherIds.has(v.id)))fail('Identifiant joueur dupliqué');
  Object.assign(club,{race,players:roster.players,composition:roster.composition,referenceRevision:roster.referenceRevision,portraitStatus:'pending',locked:action==='race'});delete club.proofs;return club;
 }
 fail('Action inconnue');
}
