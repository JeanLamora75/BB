import {createEventModal} from '/app/shared/event-modal.mjs';

// Presentation adapter only: the existing simulator owns all fictitious state and resolution.
export function createEventSimulationModal({onStart,onChoice,onComplete=()=>{},translate=k=>k,illustrationCatalog=null}={}){
 if(typeof onStart!=='function'||typeof onChoice!=='function')throw new TypeError('Simulation callbacks required');
 let configuration=null,queue=[],pendingResult=null;
 const message=(key,fallback='')=>key?(translate(key)||fallback):fallback;
 const modal=createEventModal({onAction:async action=>{
  if(action.type==='start'){modal.present({status:'RESOLVING',narrative:{heading:'Simulation en cours'},illustrationCatalog});try{await onStart();}catch(error){opening();throw error;}}
  else if(action.type==='next')advancePresentation();
  else if(action.type==='choice')await onChoice(action.code);
  else if(action.type==='complete'){modal.closeAfterCompletion(true);await onComplete();}
 }});
 function opening(){
  modal.present({status:'OPENING',illustrationCatalog,illustrationCode:configuration.opening_illustration_code,narrative:{heading:message(configuration.opening_title_key,'Simulation événementielle'),text:message(configuration.opening_description_key)},resources:{treasury:configuration.treasury},progression:{type:'start',label:'Lancer la simulation'}});
 }
 function advancePresentation(){
  const step=queue.shift();
  if(!step){showResult(pendingResult);return;}
  const p=step.presentation;
  modal.present({status:'NARRATIVE',illustrationCatalog,illustrationCode:p.illustrationCode??'event_default',narrative:{heading:message(p.titleKey,'Événement'),text:message(p.descriptionKey),consequences:(step.effects??[]).map(e=>({label:message(e.code,e.code)+' : '+String(e.before??'—')+' → '+String(e.after??'—')}))},resources:{treasury:pendingResult.after?.treasury},progression:{type:'next',label:'Continuer'}});
 }
 function showResult(result){
   if(!configuration)throw Error('Simulation non ouverte');
   const after=result.after??{};
   if(result.eventContinuation){
    modal.present({status:'CHOICE',illustrationCatalog,illustrationCode:result.illustrationCode??'event_default',narrative:{heading:'Choix à effectuer'},resources:{treasury:after.treasury},choices:(result.choices??[]).map(choice=>({code:choice.code,label:message(choice.name_key,choice.code),description:message(choice.description_key),available:choice.available===true,reason:choice.reason,effects:choice.presentationEffects??[]}))});
   }else{
    const rows=[];
    if(Number.isFinite(after.treasury))rows.push({label:'Trésorerie fictive',value:after.treasury+' PO'});
    if(after.roster?.length)rows.push({label:'Fatigue moyenne',value:(after.roster.reduce((sum,p)=>sum+p.fatigue,0)/after.roster.length).toFixed(1)+' / 100'});
    modal.present({status:'COMPLETED',illustrationCatalog,illustrationCode:configuration.closing_illustration_code,narrative:{heading:message(configuration.closing_title_key,'Simulation terminée'),text:message(configuration.closing_description_key)},summary:{rows},progression:{type:'complete',label:'Revenir au simulateur'}});
   }
 }
 return {
  open(event,state){configuration={...event,treasury:state.treasury};queue=[];pendingResult=null;opening();modal.open();},
  presentResult(result){
   pendingResult=result;
   queue=(result.cascade??[]).filter(step=>step.presentation?.narrativeMode==='narrative');
   advancePresentation();
  }
 };
}
