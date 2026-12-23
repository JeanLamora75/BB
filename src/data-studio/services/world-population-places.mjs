import {normalizeName} from './world-population-names.mjs';
import {createPlaceNamePool,placeDescription} from './world-population-place-text.mjs';
import {listNames,populationNameAvailability} from './world-population-names.mjs';
import {randomUUID,randomInt} from 'node:crypto';
import {typeFor,schemaDefaults,validateParameters,normalizePlace} from './places-core.mjs';
export async function loadPopulationPlaceCatalog(db){
 const [types,templates,items,events]=await Promise.all([
 db.query('SELECT code,parameter_schema FROM public.place_types ORDER BY code'),
 db.query('SELECT code,place_type_code,parameters FROM public.place_templates ORDER BY code'),
 db.query('SELECT template_code,item_code,selection_weight,price_modifier FROM public.place_items WHERE template_code IS NOT NULL ORDER BY template_code,item_code'),
 db.query('SELECT template_code,event_code,context_code,selection_mode,selection_weight,probability_override FROM public.place_events WHERE template_code IS NOT NULL ORDER BY template_code,context_code,event_code')]);
 const catalog=new Map(types.rows.map(t=>[t.code,{defaults:validateParameters(typeFor(t.code),schemaDefaults(t.parameter_schema)),templates:[]}]));
 const byCode=new Map();
 for(const t of templates.rows){const type=catalog.get(t.place_type_code);if(!type)continue;const template={code:t.code,parameters:validateParameters(typeFor(t.place_type_code),t.parameters),items:[],events:[]};type.templates.push(template);byCode.set(t.code,template);}
 for(const {template_code,...r} of items.rows)byCode.get(template_code)?.items.push({...r,price_modifier:Number(r.price_modifier)});
 for(const {template_code,...r} of events.rows)byCode.get(template_code)?.events.push({...r,probability_override:r.probability_override===null?null:Number(r.probability_override)});
 return catalog;
}
export function buildPlaceDraft(catalog,destinationId,type,{templateCode,draw=randomInt,id='pop_'+randomUUID().replaceAll('-','')}={}){
 const entry=catalog.get(type);if(!entry)throw Object.assign(Error('Type de lieu indisponible : '+type),{status:400});
 const template=templateCode===null?null:templateCode!==undefined?entry.templates.find(t=>t.code===templateCode):entry.templates.length?entry.templates[draw(entry.templates.length)]:null;
 if(templateCode!=null&&!template)throw Object.assign(Error('Gabarit incompatible : '+templateCode),{status:400});
 const input={id,destination_id:destinationId,place_type_code:type,template_code:template?.code??null,parameters:structuredClone(template?.parameters??entry.defaults),items:structuredClone(template?.items??[]),events:structuredClone(template?.events??[]),description_key:'draft',icon_code:['stadium','tavern','shop'].includes(type)?type:'fallback',illustration_file:null};
 const {record,items,events}=normalizePlace('places',input);
 return {...record,items,events};
}

export function assemblePlaceProposals(simulation,catalog,pool,{draw=randomInt}={}){
 const proposals=[],shortages=[];
 for(const locality of simulation.localities){
  for(const [type,objective] of Object.entries(locality.places)){
   for(let i=0;i<objective.missing;i++){
    let name;
    try{name=pool.take(type);}catch(e){if(e.status!==409)throw e;shortages.push({localityId:locality.id,type,quantity:objective.missing-i,reason:e.message});break;}
    try{
     const draft=buildPlaceDraft(catalog,locality.id,type,{draw});
     proposals.push({...draft,name,description:placeDescription(type,{draw}),localityName:locality.name??locality.id,excluded:false,locked:false});
    }catch(e){pool.release(name);throw e;}
   }
  }
 }
 return {proposals,shortages,total:proposals.length};
}
export async function preparePopulationPlaces(db,simulation){
 const [catalog,lists,availability]=await Promise.all([loadPopulationPlaceCatalog(db),listNames(),populationNameAvailability(db)]);
 const pool=createPlaceNamePool(lists,availability);
 return {...assemblePlaceProposals(simulation,catalog,pool),catalog,pool,usedNames:new Set(availability.libraries.flatMap(l=>l.usedNames).map(normalizeName))};
}

export function editPlaceProposal(prepared,id,patch){
 const row=prepared.proposals.find(p=>p.id===id);if(!row)throw Object.assign(Error('Proposition inconnue'),{status:404});
 const name=typeof patch.name==='string'?patch.name.trim():'',description=typeof patch.description==='string'?patch.description.trim():'';
 if(!name||!normalizeName(name)||!description||/[\p{Cc}]/u.test(name))throw Object.assign(Error('Nom ou description invalide'),{status:400});
 const key=normalizeName(name);
 if(key!==normalizeName(row.name)&&(prepared.proposals.some(p=>p.id!==id&&normalizeName(p.name)===key)||prepared.usedNames?.has(key)))throw Object.assign(Error('Nom déjà utilisé'),{status:409});
 const {record,items,events}=normalizePlace('places',{...row,parameters:patch.parameters});
 Object.assign(row,record,{items,events,name,description,locked:true});return row;
}
