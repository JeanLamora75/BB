export const geographyTables=Object.freeze(['regions','territories','destinations']);
export const geographyKey=(table,id,field='name')=>table+'.'+id.toLowerCase().replaceAll('-','_')+'.'+field;
export function geographySeed(pilot){
 const regionByTerritory=new Map(),regions=pilot.regions.map(r=>{
  for(const id of r.territoryIds){if(regionByTerritory.has(id))throw Error('Duplicate territory region');regionByTerritory.set(id,r.regionId);}
  return {id:r.regionId,reference_name:r.name,name_key:geographyKey('regions',r.regionId)};
 });
 const territories=pilot.territories.map(t=>({id:t.id,region_id:regionByTerritory.get(t.id)??null,reference_name:t.name,name_key:geographyKey('territories',t.id)}));
 const destinations=pilot.destinations.map(d=>({id:d.id,territory_id:d.territoryId,american_name:d.americanName,category:d.category,name_key:geographyKey('destinations',d.id)}));
 for(const rows of [regions,territories,destinations])if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Duplicate geographic ID');
 const ids=new Set(territories.map(r=>r.id));if(destinations.some(d=>!ids.has(d.territory_id)||!['M','V','P','L'].includes(d.category)))throw Error('Invalid destination');
 if([...regionByTerritory.keys()].some(id=>!ids.has(id)))throw Error('Unknown territory');
 return {regions,territories,destinations};
}
export function geographyInventory(names){
 const count=geographyTables.filter(n=>names.includes(n)).length;
 return count===0?'absent':count===geographyTables.length?'complete':'partial';
}
