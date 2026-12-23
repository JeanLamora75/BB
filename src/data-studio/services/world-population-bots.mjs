import {prepareClubRoster} from '../../../server/club/roster.mjs';
import {loadGenerationSnapshot} from './player-generation.mjs';
import {readPopulationProfiles} from './world-population-profiles.mjs';
import {readFile} from 'node:fs/promises';
import {buildClubIdentity,selectClubName} from '../../../server/club/initialization.mjs';
import {listNames} from './world-population-names.mjs';
import {readClubConfig} from '../../../server/club/config.mjs';
export function createBotIdentityFactory(lists,existing,banners,config){
 const names=new Map(lists.map(l=>[l.id,l.names]));
 const used=existing.filter(n=>typeof n==='string');
 return (destinationId,race)=>{
  if(!/^BB-D[0-9]{4,10}$/.test(destinationId)||!Object.hasOwn(config.races,race))throw Object.assign(Error('Localité ou race invalide'),{status:400});
  const name=selectClubName(names.get('teams/'+race)??[],names.get('teams/generic')??[],used);
  const identity=buildClubIdentity(name,banners,{bot:true});
  used.push(name);
  return {...identity,race,homeDestinationId:destinationId,currentDestinationId:destinationId,treasury:config.resources.treasury,excluded:false,locked:false};
 };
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
    const roster=await prepare(config,race,{db,loadSnapshot:snapshot});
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
 return assembleBotProposals(simulation,{identity,config:config.parameters,powerProfiles:profiles.power,loadSnapshot:loadGenerationSnapshot,db});
}
