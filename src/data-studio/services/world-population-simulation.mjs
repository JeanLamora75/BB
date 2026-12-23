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
