import {pilot} from '../../../lab/world/assets/geometry/pilot.mjs';
const destinations=pilot.destinations.map(d=>({id:d.id,label:d.bbName||d.americanName,territoryId:d.territoryId,category:d.category}));
if(destinations.some(d=>typeof d.id!=='string'||!d.label)||new Set(destinations.map(d=>d.id)).size!==destinations.length)throw Error('Catalogue géographique invalide');
export const listDestinations=()=>destinations.map(d=>({...d}));
export const validDestination=id=>destinations.some(d=>d.id===id);
