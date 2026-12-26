import {createEventModal} from '../shared/event-modal.mjs';
const node=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
const money=n=>new Intl.NumberFormat('fr-FR').format(n)+' PO';
export function createTavernView({map,onPurchase=()=>{}}){
 let view,controller,focus,pending=null;
 function close(){if(pending||!view)return;controller?.abort();view?.remove();view=null;map.hidden=false;const heading=document.querySelector('.wm-player-heading');if(heading)heading.textContent='Monde / Voyages';focus?.focus();}
 async function open(place){
  if(view||map.hidden)return;
  focus=document.activeElement;controller=new AbortController();const signal=controller.signal;
  view=node('section','wm-tavern');map.after(view);map.hidden=true;const heading=document.querySelector('.wm-player-heading');if(heading)heading.textContent='Monde / Voyages / Taverne';
  const header=node('header','wm-tavern-header'),back=node('button','wm-shop-back','Retour à la carte'),title=node('h2','',place.name);
  back.type='button';back.onclick=close;header.append(back,title);view.append(header);
  const scene=node('div','wm-tavern-scene'),art=node('img','wm-tavern-art');art.alt='';art.onerror=()=>{if(!art.src.endsWith('/tavern-interior-01.webp'))art.src='/assets/places/tavern-interior-01.webp';else art.remove();};scene.append(art);
  const actions=node('div','wm-tavern-actions'),status=node('div','wm-tavern-events','Chargement des prestations…');status.setAttribute('role','status');const examples=node('section','wm-tavern-examples');examples.append(node('h3','','Il peut se passer des choses à la taverne…'));const exampleList=node('div','wm-tavern-example-list');for(const [file,label,description] of [['tavern-brawl-icon.webp','Une bagarre !','L’ambiance pourrait vite dégénérer…'],['tavern-informant-icon.webp','Une rencontre intéressante !','Un informateur pourrait partager des rumeurs…']]){const entry=node('div','wm-tavern-example'),img=node('img'),copy=node('div');img.alt='';img.src='/assets/places/'+file;img.onerror=()=>img.remove();copy.append(node('strong','',label),node('p','',description));entry.append(img,copy);exampleList.append(entry);}examples.append(exampleList);scene.append(actions,examples,status);view.append(scene);back.focus();
  try{
   const response=await fetch('/api/tavern?'+new URLSearchParams({placeId:place.id}),{credentials:'same-origin',cache:'no-store',signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Taverne indisponible');if(signal.aborted)return;
   title.textContent=data.name||place.name;
   art.src='/assets/places/'+(/^[a-z0-9_-]+\.webp$/.test(data.illustration??'')?data.illustration:'tavern-interior-01.webp');
   const buttons=[];
   const update=()=>{back.disabled=!!pending;for(const {button,action} of buttons)button.disabled=!!pending||!data.enabled||action.price===null||Number(data.treasury)<action.price;};
   function showChoice(initial,csrf){
    let current=initial,request=null;
    pending={eventId:current.eventId};update();
    const modal=createEventModal({onAction:async action=>{
     if(action.type==='acknowledge'){modal.closeAfterCompletion(true);pending=null;update();return;}
     if(action.type!=='choice')return;
     if(request&&request.choiceCode!==action.code)throw Error('Réessayez le choix précédent');
     request??={commandId:crypto.randomUUID(),eventId:current.eventId,version:String(current.version),choiceCode:action.code,csrf};
     const response=await fetch('/api/events/pending',{method:'POST',credentials:'same-origin',cache:'no-store',body:new URLSearchParams(request)});
     const result=await response.json();
     if(!response.ok){if(result.definitive)request=null;throw Error(result.error||'Choix non confirmé');}
     request=null;current=result;
     if(result.completed){
      data.treasury=result.treasury;onPurchase(result);
      status.textContent='Prestation effectuée. Trésorerie : '+money(result.treasury);
      const consequences=(result.events??[]).flatMap(e=>{
       const morale=(e.trace??[]).filter(t=>t.key==='morale'&&Number.isFinite(t.before)&&Number.isFinite(t.after));
       return morale.length?[{label:'Variation totale du moral : '+morale.reduce((sum,t)=>sum+t.after-t.before,0)}]:[];
      });
      modal.present({status:'COMPLETED',narrative:{heading:'Prestation terminée',consequences},summary:{rows:[{label:'Trésorerie',value:money(result.treasury)}]},progression:{type:'acknowledge',label:'Retour à la taverne'}});
     }else present();
    }});
    function present(){modal.present({status:'CHOICE',narrative:{heading:current.heading??'Événement'},choices:current.choices??[],resources:{treasury:Number(current.treasury)}});}
    present();modal.open();
   }
   for(const action of data.actions){
    const eat=action.code==='eat',label=eat?'Faire manger l’équipe':'Payer une tournée à l’équipe';
    const button=node('button','wm-tavern-action'),icon=node('img'),copy=node('span');icon.alt='';icon.src='/assets/places/'+(eat?'tavern-meal.webp':'tavern-drinks.webp');icon.onerror=()=>icon.remove();
    copy.append(node('strong','',label),node('small','',action.price===null?'Tarif non configuré':money(action.price)));
    button.type='button';button.append(icon,copy,node('span','wm-tavern-chevron','›'));buttons.push({button,action});actions.append(button);
    button.onclick=()=>{
     if(pending)return;
     const dialog=node('dialog','wm-shop-confirm'),cancel=node('button','','Annuler'),confirm=node('button','wm-shop-buy','Confirmer');
     cancel.type=confirm.type='button';dialog.append(node('h3','',label),node('p','',money(action.price)),cancel,confirm);view.append(dialog);
     cancel.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
     confirm.onclick=()=>{
      if(pending)return;dialog.close();pending={commandId:crypto.randomUUID(),placeId:place.id,action:action.code,price:String(action.price),csrf:data.csrf};update();
      let submitting=false;
      async function submit(){
       if(submitting||!pending)return;submitting=true;status.textContent='Prestation en cours…';
       try{
        const response=await fetch('/api/tavern',{method:'POST',credentials:'same-origin',cache:'no-store',body:new URLSearchParams(pending)});const result=await response.json();
        if(!response.ok){if(!result.definitive)throw Error('Résultat non confirmé');pending=null;status.textContent=result.error||'Prestation refusée';update();return;}
        if(result.completed===false){showChoice(result,data.csrf);return;}
        pending=null;data.treasury=result.treasury;status.textContent='Prestation effectuée. Trésorerie : '+money(result.treasury);
        for(const event of result.events??[]){
         const appendImage=src=>{if(typeof src!=='string'||!/^\/assets\/ui\/illustrations\/[a-z0-9-]+\.webp$/.test(src))return;const img=node('img','wm-tavern-event-art');img.alt='';img.onerror=()=>img.remove();img.src=src;status.append(img);};
         if(event.name)status.append(node('h3','wm-tavern-event-title',event.name));
         appendImage(event.openingImage);
         if(event.opening)status.append(node('p','',event.opening));
         for(const outcome of event.outcomes??[]){appendImage(outcome.image);if(outcome.name)status.append(node('strong','',outcome.name));if(outcome.description)status.append(node('p','',outcome.description));}
         appendImage(event.closingImage);
         if(event.closing)status.append(node('p','',event.closing));
         const morale=(event.trace??[]).filter(t=>t.key==='morale'&&Number.isFinite(t.before)&&Number.isFinite(t.after));
         const delta=morale.reduce((sum,t)=>sum+t.after-t.before,0);
         if(morale.length)status.append(node('p','','Variation totale du moral : '+(delta>0?'+':'')+delta));
         if(event.treasuryDelta)status.append(node('p','','Événement financier : '+(event.treasuryDelta>0?'+':'−')+money(Math.abs(event.treasuryDelta))));
        }
        update();onPurchase(result);
        const immersive=(result.events??[]).filter(e=>e.presentationMode==='immersive');
        if(immersive.length){
         const pages=immersive.flatMap(e=>{
          const entries=[{heading:e.name,text:e.opening,src:e.openingImage},...(e.outcomes??[]).map(o=>({heading:o.name??e.name,text:o.description,src:o.image})),{heading:e.name,text:e.closing,src:e.closingImage}];
          return entries.filter(p=>p.text||p.src);
         });
         let index=0;
         const modal=createEventModal({onAction:async action=>{if(action.type==='acknowledge')modal.closeAfterCompletion(true);else if(action.type==='advance'){index++;present();}}});
         function present(){
          const page=pages[index];
          if(!page){modal.present({status:'COMPLETED',narrative:{heading:'Prestation terminée'},summary:{rows:[{label:'Trésorerie',value:money(result.treasury)}]},progression:{type:'acknowledge',label:'Retour à la taverne'}});return;}
          const file=page.src?.split('/').pop();
          modal.present({status:'NARRATIVE',illustrationCode:file?'tavern_scene':undefined,illustrationCatalog:file?{tavern_scene:file}:undefined,narrative:{heading:page.heading??'Événement',text:page.text??''},progression:{type:'advance',label:'Continuer'}});
         }
         present();modal.open();
        }
       }catch{status.textContent='Résultat non confirmé. ';const retry=node('button','','Réessayer');retry.type='button';retry.onclick=submit;status.append(retry);}finally{submitting=false;}
      }
      submit();
     };dialog.showModal();
    };
   }
   const enabled=data.enabled;data.enabled=false;update();status.textContent='Vérification des événements en cours…';
   const resumed=await fetch('/api/events/pending',{credentials:'same-origin',cache:'no-store',signal});
   if(signal.aborted)return;
   if(!resumed.ok){status.textContent='Impossible de vérifier les événements en cours.';return;}
   data.enabled=enabled;update();status.textContent=data.enabled?'':'Prestations indisponibles.';
   if(resumed.ok&&!signal.aborted){const saved=await resumed.json();if(saved.event?.origin==='tavern'&&saved.event.placeId===place.id)showChoice(saved.event,saved.csrf);else if(saved.event){pending={eventId:saved.event.eventId};update();back.disabled=false;back.onclick=()=>{pending=null;close();};status.textContent='Reprenez votre événement dans son établissement d’origine.';}}
  }catch(e){if(!signal.aborted)status.textContent=e.message;}
 }
 return {open,close};
}
