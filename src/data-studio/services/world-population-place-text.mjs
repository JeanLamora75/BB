import {randomInt} from 'node:crypto';
import {normalizeName} from './world-population-names.mjs';
const descriptions={
 stadium:['A local arena where the roar of the crowd follows every play.','A sporting ground that brings travelling teams and local supporters together.','A familiar gathering place for supporters on match days.'],
 tavern:['A welcoming stop for travelling teams and local regulars.','A lively meeting place for supporters to exchange stories after a match.','A resting place for weary travellers and visiting players.'],
 shop:['A local trading post serving travelling teams and residents.','A merchant establishment catering to the needs of visiting players.','A familiar stop for teams preparing for their next journey.'],
 healer:['A place where travelling players can seek care after a demanding match.','A local establishment devoted to the care of injured players.','A quiet refuge for players seeking treatment on the road.'],
 customization:['A workshop where players can refresh their appearance.','A local establishment dedicated to personal style.','A meeting place for players looking to change their look.']
};
export function createPlaceNamePool(lists,availability,{draw=randomInt}={}){
 if(availability.unresolved)throw Object.assign(Error('Noms existants non résolus : '+availability.unresolved),{status:409});
 const used=new Set(availability.libraries.flatMap(l=>l.usedNames??[]).map(normalizeName));
 const pools=new Map(lists.filter(l=>l.id.startsWith('establishments/')).map(l=>[l.id.slice('establishments/'.length),l.names.filter(n=>!used.has(normalizeName(n)))]));
 const reserved=new Map();
 return {
 claim(type,name){const key=normalizeName(name);if(used.has(key))return false;used.add(key);reserved.set(key,{type,name});return true;},
 take(type){const pool=pools.get(type)??[];while(pool.length){const i=draw(pool.length),name=pool[i];pool[i]=pool.at(-1);pool.pop();const key=normalizeName(name);if(used.has(key))continue;used.add(key);reserved.set(key,{type,name});return name;}throw Object.assign(Error('Référentiel épuisé : '+type),{status:409});},
 release(name){const key=normalizeName(name),entry=reserved.get(key);if(!entry)return false;reserved.delete(key);used.delete(key);if(pools.has(entry.type))pools.get(entry.type).push(entry.name);return true;}
 };
}
export function placeDescription(type,{draw=randomInt,previous}={}){
 const choices=descriptions[type];if(!choices)throw Object.assign(Error('Type de lieu inconnu : '+type),{status:400});
 const available=choices.filter(t=>t!==previous);return available[draw(available.length)];
}
