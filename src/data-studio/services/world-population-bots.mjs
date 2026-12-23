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
