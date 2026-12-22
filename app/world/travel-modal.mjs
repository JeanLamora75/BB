import {createEventModal} from '../shared/event-modal.mjs';

// The server owns every travel transition. This adapter only renders confirmed state.
export function createTravelModal({onAdvance,onChoice,onAcknowledge,onStart,onCancel,translate=k=>k}){
 let current=null,shownVersion=null;
 const label=(key,fallback='')=>key?(current?.presentation?.messages?.[key]??(translate(key)!==key?translate(key):fallback)):fallback;
 const modal=createEventModal({onAction:async action=>{
  if(action.type==='start'){await onStart(current);return;}
  if(action.type==='cancel'){await onCancel(current);modal.closeBeforeStart();current=null;shownVersion=null;return;}
  if(!current)throw Error('Voyage indisponible');
  if(action.type==='advance')await onAdvance(current);
  else if(action.type==='choice')await onChoice(current,action.code);
  else if(action.type==='acknowledge'){await onAcknowledge(current);modal.closeAfterCompletion(true);current=null;shownVersion=null;}
 }});
 function prepare(preview){
  current=preview;shownVersion=null;
  const p=preview.presentation??{};
  modal.present({status:'OPENING',cancellable:!preview.commandPending,illustrationCatalog:p.illustrationCatalog,illustrationCode:p.opening?.illustrationCode,narrative:{heading:label(p.opening?.titleKey,'Préparation du voyage'),text:label(p.opening?.descriptionKey),consequences:[{label:'Destination : '+preview.destinationName},{label:'Coût : '+preview.treasuryCost+' PO'},{label:'Fatigue : +'+preview.fatigueCost+' / joueur'}]},resources:{treasury:preview.treasury},progression:{type:'start',label:preview.commandPending?'Réessayer le départ':'Prendre la route'}});
  modal.open();return true;
 }
 function present(travel){
  if(!travel?.narrative)return false;
  current=travel;
  const n=travel.narrative,p=travel.presentation??{},automatic=n.executionMode==='automatic';
  const status=automatic&&n.status!=='COMPLETED'?'RESOLVING':n.status;
  const view={status,illustrationCatalog:p.illustrationCatalog,resources:status==='COMPLETED'?{}:{treasury:travel.treasury}};
  if(status==='OPENING'){
   view.illustrationCode=p.opening?.illustrationCode;
   view.narrative={heading:label(p.opening?.titleKey,'Préparation du voyage'),text:label(p.opening?.descriptionKey)};
   view.progression={type:'advance',label:'Prendre la route'};
  }else if(status==='NARRATIVE'){
   const step=p.steps?.[n.currentStep]??{};
   view.illustrationCode=step.illustrationCode;
   view.narrative={heading:label(step.titleKey,'Sur la route'),text:label(step.descriptionKey),consequences:step.consequences??[]};
   view.progression={type:'advance',label:'Continuer'};
  }else if(status==='CHOICE'){
   const step=p.steps?.[n.currentStep]??{};
   view.illustrationCode=step.illustrationCode;
   view.narrative={heading:label(step.titleKey,'Une décision à prendre'),text:label(step.descriptionKey),consequences:step.consequences??[]};
   view.choices=(travel.choices??[]).map(c=>({code:c.code,label:c.name??label(c.name_key,c.code),description:c.description??label(c.description_key),available:c.available===true,reason:c.reason,effects:c.presentationEffects??[]}));
  }else if(status==='COMPLETED'){
   view.illustrationCode=p.closing?.illustrationCode;
   view.narrative={heading:label(p.closing?.titleKey,'Voyage terminé'),text:label(p.closing?.descriptionKey)};
   const rows=[];
   const changes=(travel.trace??[]).filter(e=>e.key==='treasury'&&Number.isFinite(e.before)&&Number.isFinite(e.after)).map(e=>e.after-e.before);
   rows.push({label:'Dépenses',value:changes.reduce((sum,n)=>sum+Math.max(0,-n),0)+' PO'},{label:'Gains',value:changes.reduce((sum,n)=>sum+Math.max(0,n),0)+' PO'});
   if(Number.isFinite(travel.treasury))rows.push({label:'Trésorerie restante',value:travel.treasury+' PO'});
   if(travel.roster?.length){
    const average=travel.roster.reduce((sum,r)=>sum+r.fatigue,0)/travel.roster.length;
    const ids=new Set(travel.roster.map(r=>String(r.id)));
    const delta=(travel.trace??[]).filter(e=>e.key==='fatigue'&&ids.has(String(e.character_id))&&Number.isFinite(e.before)&&Number.isFinite(e.after)).reduce((sum,e)=>sum+e.after-e.before,0)/travel.roster.length;
    const format=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1});
    rows.push({label:'Fatigue moyenne',value:format(average)+' / 100'},{label:'Variation de fatigue moyenne',value:(delta>0?'+':'')+format(delta)+' pts'});
   }
   view.summary={rows,automatic,automaticChoices:automatic?(n.decisions??[]).map(d=>label(p.choiceLabels?.[d.choiceCode],'Choix automatique')):[]};
   view.progression={type:'acknowledge',label:'Explorer la localité'};
  }else view.narrative={heading:automatic?'Voyage en résolution automatique':'Voyage en cours'};
  const key=travel.travelId+':'+travel.version+':'+status;
  if(shownVersion!==key){modal.present(view);shownVersion=key;}
  modal.open();return true;
 }
 return {prepare,present,isOpen:()=>modal.element.open};
}
