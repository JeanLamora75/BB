import {createEventIllustrationLoadState,eventIllustrationLoaded,eventIllustrationFailed} from '../../src/events/illustrations.mjs';
let activeEventDialog=null;
// Generic immersive event presentation. No business resolution or persistence.
export function createEventModal({onAction}={}){
 if(typeof onAction!=='function')throw new TypeError('Event action handler required');
 const dialog=document.createElement('dialog');
 dialog.className='event-modal';
 dialog.setAttribute('aria-labelledby','event-modal-title');
 const title=document.createElement('h2');title.id='event-modal-title';title.tabIndex=-1;
 const banner=document.createElement('div');banner.className='event-modal-banner';banner.setAttribute('aria-hidden','true');
 const narrative=document.createElement('section');narrative.className='event-modal-narrative';
 const actions=document.createElement('section');actions.className='event-modal-actions';actions.setAttribute('aria-label','Actions');
 const status=document.createElement('p');status.className='event-modal-status';status.setAttribute('role','status');
 const description=document.createElement('p');description.className='event-modal-description';
 const effects=document.createElement('ul');effects.className='event-modal-effects';effects.setAttribute('aria-label','Conséquences');
 narrative.append(title,description,effects);const choices=document.createElement('div');choices.className='event-modal-choices';
 const progression=document.createElement('button');progression.type='button';progression.hidden=true;
 const cancel=document.createElement('button');cancel.type='button';cancel.hidden=true;cancel.textContent='Annuler';
 const resources=document.createElement('p');resources.className='event-modal-resources';resources.hidden=true;
 const summary=document.createElement('dl');summary.className='event-modal-summary';summary.hidden=true;
 const controls=document.createElement('div');controls.className='event-modal-controls';controls.append(progression,cancel);cancel.className='event-modal-cancel';
 actions.append(choices,summary,resources,controls,status);dialog.append(banner,narrative,actions);
 dialog.addEventListener('cancel',event=>event.preventDefault());
 function setNarrative({heading='',text='',consequences=[]}={}){
  title.textContent=String(heading);
  description.textContent=String(text);
  description.hidden=!description.textContent;
  effects.replaceChildren();
  for(const consequence of consequences){
   const item=document.createElement('li');
   item.textContent=String(consequence.label??'');
   if(['beneficial','adverse','neutral'].includes(consequence.tone))item.dataset.tone=consequence.tone;
   effects.append(item);
  }
  effects.hidden=!effects.childElementCount;
 }
 function setResources({treasury=null}={}){
  resources.hidden=!Number.isFinite(treasury);
  resources.textContent=resources.hidden?'':'Trésorerie disponible : '+new Intl.NumberFormat('fr-FR').format(treasury)+' PO';
 }
 function setSummary({rows=[],automatic=false,automaticChoices=[]}={}){
  summary.replaceChildren();
  function add(label,value){
   const term=document.createElement('dt');term.textContent=String(label);
   const detail=document.createElement('dd');detail.textContent=String(value);
   summary.append(term,detail);
  }
  for(const row of rows)add(row.label??'',row.value??'');
  if(automatic){
   add('Résolution','Voyage terminé automatiquement pendant votre absence.');
   if(automaticChoices.length)add('Choix automatiques',automaticChoices.map(String).join(' · '));
  }
  summary.hidden=!summary.childElementCount;
 }
 let busy=false;
 let progressionAction=null;
 function syncActions(){
  dialog.setAttribute('aria-busy',String(busy));
  for(const button of choices.querySelectorAll('button'))button.disabled=busy||button.dataset.available!=='true';
  progression.disabled=busy||!progressionAction;
  cancel.disabled=busy;
 }
 function setStatus(message=''){status.textContent=String(message);}
 async function dispatch(action){
  if(busy||!dialog.open)return false;
  busy=true;syncActions();setStatus('Résolution en cours…');
  try{await onAction(action);setStatus();return true;}
  catch{setStatus('Action non confirmée. Vérifiez la connexion et reprenez depuis l’état réel du jeu.');return false;}
  finally{busy=false;syncActions();}
 }
 function setProgression(action=null){
  progressionAction=action;
  progression.hidden=!action;
  controls.hidden=!action&&cancel.hidden;
  progression.textContent=action?String(action.label??'Continuer'):'';
  syncActions();
 }
 progression.addEventListener('click',()=>{if(progressionAction)void dispatch(progressionAction);});
 cancel.addEventListener('click',()=>{if(!cancel.hidden)void dispatch({type:'cancel'});});
 function setChoices(items=[]){
  choices.replaceChildren();
  choices.dataset.count=String(items.length);
  for(const choice of items){
   const card=document.createElement('article');card.className='event-modal-choice';
   const heading=document.createElement('h3');heading.textContent=String(choice.label??'');
   const description=document.createElement('p');description.textContent=String(choice.description??'');
   card.append(heading,description);
   const effects=document.createElement('ul');
   for(const effect of choice.effects??[]){
    const item=document.createElement('li');item.textContent=String(effect.label??'');
    if(['beneficial','adverse','neutral'].includes(effect.tone))item.dataset.tone=effect.tone;
    effects.append(item);
   }
   if(effects.childElementCount)card.append(effects);
   if(choice.risk){const risk=document.createElement('p');risk.textContent=String(choice.risk);card.append(risk);}
   const button=document.createElement('button');button.type='button';
   button.textContent=String(choice.actionLabel??'Choisir');
   button.setAttribute('aria-label',button.textContent+' : '+heading.textContent);
   button.dataset.available=String(choice.available===true);
   button.disabled=choice.available!==true;
   if(button.disabled){
    const reason=document.createElement('p');reason.className='event-modal-choice-reason';
    reason.textContent=String(choice.reason??'Choix indisponible');card.append(reason);
   }
   button.addEventListener('click',()=>{if(choice.available===true)void dispatch({type:'choice',code:choice.code});});
   card.append(button);choices.append(card);
  }
  syncActions();
 }
 let previousFocus=null;
 let imageGeneration=0;
 function setIllustration(code,catalog=null){
  const generation=++imageGeneration;
  let state=createEventIllustrationLoadState(code,catalog);
  function render(){
   banner.replaceChildren();
   if(!state.src)return;
   const img=document.createElement('img');
   img.alt='';img.width=state.width;img.height=state.height;
   const src=state.src;
   img.addEventListener('load',()=>{
    if(generation!==imageGeneration||img.parentNode!==banner)return;
    state=eventIllustrationLoaded(state,src);
   },{once:true});
   img.addEventListener('error',()=>{
    if(generation!==imageGeneration||img.parentNode!==banner)return;
    state=eventIllustrationFailed(state,src);render();
   },{once:true});
   banner.append(img);img.src=src;
  }
  render();
 }
 const states=new Set(['OPENING','RESOLVING','NARRATIVE','CHOICE','FINALIZING','COMPLETED']);
 let currentIllustration;
 function present(view){
  if(!view||!states.has(view.status))throw new TypeError('Invalid event presentation state');
  dialog.dataset.state=view.status;
  const catalog=view.illustrationCatalog??null;
  const image=createEventIllustrationLoadState(view.illustrationCode,catalog);
  const imageKey=JSON.stringify([image.src,image.fallbackSrc]);
  if(currentIllustration!==imageKey){
   currentIllustration=imageKey;
   setIllustration(view.illustrationCode,catalog);
  }
  cancel.hidden=!(view.status==='OPENING'&&view.cancellable===true);
  setNarrative(view.narrative);
  setResources(view.resources);
  setSummary(view.status==='COMPLETED'?view.summary:undefined);
  setChoices(view.status==='CHOICE'?(view.choices??[]):[]);
  const progressionStates=['OPENING','NARRATIVE','COMPLETED'];
  setProgression(progressionStates.includes(view.status)?(view.progression??null):null);
  setStatus(view.message??(['RESOLVING','FINALIZING'].includes(view.status)?'Résolution en cours…':''));
  if(dialog.open)title.focus();
 }
 return {
  element:dialog,banner,narrative,actions,title,status,setIllustration,setNarrative,setChoices,setProgression,setStatus,setResources,setSummary,dispatch,present,
  open(){
   if(dialog.open)return;
   if(activeEventDialog&&activeEventDialog!==dialog)throw new Error('Une modale événementielle est déjà ouverte');
   previousFocus=document.activeElement;
   if(!dialog.isConnected)document.body.append(dialog);
   try{dialog.showModal();activeEventDialog=dialog;title.focus();}
   catch(error){dialog.remove();throw error;}
  },
  closeBeforeStart(){
   if(cancel.hidden||dialog.dataset.state!=='OPENING'||!dialog.open)return false;
   imageGeneration++;currentIllustration=undefined;banner.replaceChildren();dialog.close();dialog.remove();
   if(activeEventDialog===dialog)activeEventDialog=null;
   if(previousFocus?.isConnected)previousFocus.focus();
   return true;
  },
  closeAfterCompletion(completed){
   if(completed!==true||dialog.dataset.state!=='COMPLETED'||!dialog.open)return false;
   imageGeneration++;currentIllustration=undefined;banner.replaceChildren();dialog.close();dialog.remove();
   if(activeEventDialog===dialog)activeEventDialog=null;
   if(previousFocus?.isConnected)previousFocus.focus();
   return true;
  }
 };
}
