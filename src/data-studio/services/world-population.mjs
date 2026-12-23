import {readClubConfig} from '../../../server/club/config.mjs';

export const coverageSql = `
WITH places AS (
 SELECT destination_id,
 count(*) FILTER (WHERE place_type_code='stadium')::int AS stadiums,
 count(*) FILTER (WHERE place_type_code='tavern')::int AS taverns
 FROM public.places GROUP BY destination_id
), roster AS (
 SELECT c.id,c.home_destination_id,c.race_id,c.initialized_at,
 p.race_id AS player_race,p.position_id,count(p.id)::int AS quantity
 FROM bb_game.clubs c LEFT JOIN public.players p ON p.club_id=c.id
 WHERE c.manager_id IS NULL
 GROUP BY c.id,c.home_destination_id,c.race_id,c.initialized_at,p.race_id,p.position_id
), bots AS (
 SELECT home_destination_id, jsonb_agg(jsonb_build_object(
 'id',id,'race',race_id,'initialized',initialized_at IS NOT NULL,
 'playerRace',player_race,'position',position_id,'quantity',quantity)) AS roster
 FROM roster GROUP BY home_destination_id
)
SELECT d.id,d.american_name,d.name_key,d.territory_id,t.region_id,t.reference_name AS territory_name,r.reference_name AS region_name,
 coalesce(p.stadiums,0) AS stadiums,coalesce(p.taverns,0) AS taverns,
 coalesce(b.roster,'[]'::jsonb) AS roster
FROM public.destinations d JOIN public.territories t ON t.id=d.territory_id
JOIN public.regions r ON r.id=t.region_id
LEFT JOIN places p ON p.destination_id=d.id
LEFT JOIN bots b ON b.home_destination_id=d.id
ORDER BY d.american_name,d.id`;

export function summarizeLocality(row,config){
 const clubs=new Map();
 for(const group of row.roster){
  if(!clubs.has(group.id))clubs.set(group.id,[]);
  clubs.get(group.id).push(group);
 }
 let bots=0;
 for(const groups of clubs.values()){
  const {race,initialized}=groups[0];
  const limits=config.races[race];
  if(!initialized||!limits||groups.some(g=>g.quantity>0&&(g.playerRace!==race||!Object.hasOwn(limits,g.position))))continue;
  const counts=new Map();
  for(const g of groups)counts.set(g.position,(counts.get(g.position)??0)+g.quantity);
  if(groups.reduce((n,g)=>n+g.quantity,0)!==config.size)continue;
  if(Object.entries(limits).every(([pos,{min,max}])=>(counts.get(pos)??0)>=min&&(counts.get(pos)??0)<=max))bots++;
 }
 const {roster,...locality}=row;
 const missing={stadiums:Number(row.stadiums===0),taverns:Number(row.taverns===0),bots:Number(bots===0)};
 const total=Object.values(missing).reduce((a,b)=>a+b,0);
 return {...locality,bots,botClubs:clubs.size,missing,state:total===0?'complete':total===3?'empty':'partial'};
}

export async function worldPopulationCoverage(db){
 const {parameters}=await readClubConfig(db);
 const {rows}=await db.query(coverageSql);
 const localities=rows.map(row=>summarizeLocality(row,parameters));
 const totals={localities:localities.length,complete:0,partial:0,empty:0,stadiums:0,taverns:0,bots:0,missing:{stadiums:0,taverns:0,bots:0}};
 for(const row of localities){
  totals[row.state]++;
  for(const key of ['stadiums','taverns','bots']){totals[key]+=row[key];totals.missing[key]+=row.missing[key];}
 }
 return {localities,totals};
}
