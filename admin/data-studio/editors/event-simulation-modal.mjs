import {createEventModal} from '/app/shared/event-modal.mjs';

// Presentation adapter only: the existing simulator owns all fictitious state and resolution.
export function createEventSimulationModal({onStart,onChoice,onInterrupt,onComplete=()=>{},translate=k=>k,illustrationCatalog=null}={}){
 if(typeof onStart!=='function'||typeof onChoice!=='function')throw new TypeError('Simulation callbacks required');
 let configuration=null,queue=[],pendingResult=null,history=[],choiceLabels=new Map();
 const message=(key,fallback='')=>key?(translate(key)||fallback):fallback;
 const signed=n=>(n>0?'+':'')+new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(n);
 function describeEffect(e){
  if(e.type==='stat_delta'&&Number.isFinite(e.value)){
   if(e.target==='team'&&e.metric==='treasury')return {label:(e.value<0?'Coût : ':'Gain : ')+Math.abs(e.value)+' PO',tone:e.value<0?'adverse':e.value>0?'beneficial':'neutral'};
   if(e.target==='all_characters'&&e.metric==='fatigue')return {label:'Fatigue collective : '+signed(e.value)+' points par joueur',tone:e.value>0?'adverse':e.value<0?'beneficial':'neutral'};
  }
  return {label:message('effects.'+e.code+'.name',e.code),tone:'neutral'};
 }
 function describeConsequences(trace){
  const groups=new Map();
  for(const e of trace){
   const key=e.code;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(e);
  }
  return [...groups].map(([code,entries])=>{
   const numeric=entries.every(e=>Number.isFinite(e.before)&&Number.isFinite(e.after));
   const label=message('effects.'+code+'.name',code);
   if(!numeric)return {label,tone:'neutral'};
   const delta=entries.reduce((sum,e)=>sum+e.after-e.before,0)/entries.length;
   return {label:label+' : '+signed(delta)+(entries.length>1?' en moyenne':''),tone:'neutral'};
  });
 }
 const modal=createEventModal({onAction:async action=>{
  if(action.type==='start'){modal.present({status:'RESOLVING',narrative:{heading:'Simulation en cours'},illustrationCatalog});try{await onStart();}catch(error){opening();throw error;}}
  else if(action.type==='interrupt'){await onInterrupt();}
  else if(action.type==='next')advancePresentation();
  else if(action.type==='choice')await onChoice(action.code);
  else if(action.type==='complete'){modal.closeAfterCompletion(true);await onComplete();}
 }});
 const interrupt=document.createElement('button');interrupt.type='button';interrupt.textContent='Simuler une interruption';interrupt.hidden=true;
 modal.actions.append(interrupt);
 interrupt.addEventListener('click',async()=>{
  if(interrupt.disabled||modal.element.getAttribute('aria-busy')==='true'||typeof onInterrupt!=='function')return;
  interrupt.disabled=true;
  try{await modal.dispatch({type:'interrupt'});}finally{interrupt.disabled=false;}
 });
 function opening(){
  modal.present({status:'OPENING',illustrationCatalog,illustrationCode:configuration.opening_illustration_code,narrative:{heading:message(configuration.opening_title_key,'Simulation événementielle'),text:message(configuration.opening_description_key)},resources:{treasury:configuration.treasury},progression:{type:'start',label:'Lancer la simulation'}});
 }
 function advancePresentation(){
  interrupt.hidden=true;
  const step=queue.shift();
  if(!step){showResult(pendingResult);return;}
  const p=step.presentation;
  if(pendingResult.eventContinuation&&queue.length===0){showResult(pendingResult,step);return;}
  modal.present({status:'NARRATIVE',illustrationCatalog,illustrationCode:p.illustrationCode??'event_default',narrative:{heading:message(p.titleKey,'Événement'),text:message(p.descriptionKey),consequences:describeConsequences(step.effects??[])},resources:{treasury:pendingResult.after?.treasury},progression:{type:'next',label:'Continuer'}});
 }
 function showResult(result,choiceContext=null){
   if(!configuration)throw Error('Simulation non ouverte');
   const after=result.after??{};
   interrupt.hidden=!result.eventContinuation||typeof onInterrupt!=='function';
   if(result.eventContinuation){
    modal.present({status:'CHOICE',illustrationCatalog,illustrationCode:choiceContext?.presentation?.illustrationCode??result.illustrationCode??'event_default',narrative:choiceContext?{heading:message(choiceContext.presentation.titleKey,'Choix à effectuer'),text:message(choiceContext.presentation.descriptionKey),consequences:describeConsequences(choiceContext.effects??[])}:{heading:'Choix à effectuer'},resources:{treasury:after.treasury},choices:(result.choices??[]).map(choice=>({code:choice.code,label:message(choice.name_key,choice.code),description:message(choice.description_key),available:choice.available===true,reason:choice.reason,effects:(choice.presentationEffects??[]).map(describeEffect)}))});
   }else{
    const rows=[];
    const treasuryChanges=history.filter(e=>e.key==='treasury'&&Number.isFinite(e.before)&&Number.isFinite(e.after)).map(e=>e.after-e.before);
    const spent=treasuryChanges.reduce((sum,n)=>sum+Math.max(0,-n),0),earned=treasuryChanges.reduce((sum,n)=>sum+Math.max(0,n),0);
    rows.push({label:'Dépenses',value:spent+' PO'},{label:'Gains',value:earned+' PO'});
    if(Number.isFinite(after.treasury))rows.push({label:'Trésorerie fictive',value:after.treasury+' PO'});
    if(after.roster?.length){
     const average=after.roster.reduce((sum,p)=>sum+p.fatigue,0)/after.roster.length;
     rows.push({label:'Fatigue moyenne finale',value:average.toFixed(1)+' / 100'});
     if(Number.isFinite(configuration.initialFatigue))rows.push({label:'Variation moyenne réelle',value:signed(average-configuration.initialFatigue)+' points'});
    }
    modal.present({status:'COMPLETED',illustrationCatalog,illustrationCode:configuration.closing_illustration_code,narrative:{heading:message(configuration.closing_title_key,'Simulation terminée'),text:message(configuration.closing_description_key)},summary:{rows,automatic:result.executionMode==='automatic',automaticChoices:(result.automaticChoices??[]).map(code=>choiceLabels.get(code)??'Choix automatique')},progression:{type:'complete',label:'Revenir au simulateur'}});
   }
 }
 return {
  open(event,state){configuration={...event,treasury:state.treasury,initialFatigue:state.roster?.length?state.roster.reduce((sum,p)=>sum+p.fatigue,0)/state.roster.length:null};queue=[];pendingResult=null;history=[];choiceLabels.clear();interrupt.hidden=true;opening();modal.open();},
  presentResult(result){
   pendingResult=result;
   for(const choice of result.choices??[])choiceLabels.set(choice.code,message(choice.name_key,'Choix automatique'));
   history.push(...(result.trace??[]));
   queue=result.executionMode==='automatic'?[]:(result.cascade??[]).filter(step=>step.presentation?.narrativeMode==='narrative');
   advancePresentation();
  }
 };
}
