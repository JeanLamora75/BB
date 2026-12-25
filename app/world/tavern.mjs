const node=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
const money=n=>new Intl.NumberFormat('fr-FR').format(n)+' PO';
export function createTavernView({map}){
 let view,controller,focus;
 function close(){controller?.abort();view?.remove();view=null;map.hidden=false;focus?.focus();}
 async function open(place){
  if(view||map.hidden)return;
  focus=document.activeElement;controller=new AbortController();const signal=controller.signal;
  view=node('section','wm-tavern');map.after(view);map.hidden=true;
  const header=node('header','wm-tavern-header'),back=node('button','wm-shop-back','Retour à la carte'),title=node('h2','',place.name);
  back.type='button';back.onclick=close;header.append(back,title);view.append(header);
  const scene=node('div','wm-tavern-scene'),art=node('img','wm-tavern-art');art.alt='';art.onerror=()=>art.remove();scene.append(art);
  const actions=node('div','wm-tavern-actions'),status=node('div','wm-tavern-events','Chargement des prestations…');status.setAttribute('role','status');scene.append(actions,status);view.append(scene);back.focus();
  try{
   const response=await fetch('/api/tavern?'+new URLSearchParams({placeId:place.id}),{credentials:'same-origin',cache:'no-store',signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Taverne indisponible');if(signal.aborted)return;
   title.textContent=data.name||place.name;
   art.src='/assets/places/'+(/^[a-z0-9_-]+\.webp$/.test(data.illustration??'')?data.illustration:'tavern-interior.webp');
   for(const action of data.actions){
    const eat=action.code==='eat',label=eat?'Faire manger l’équipe':'Payer une tournée à l’équipe';
    const button=node('button','wm-tavern-action'),icon=node('img'),copy=node('span');icon.alt='';icon.src='/assets/places/'+(eat?'tavern-meal.webp':'tavern-drinks.webp');icon.onerror=()=>icon.remove();
    copy.append(node('strong','',label),node('small','',action.price===null?'Tarif non configuré':money(action.price)));
    button.type='button';button.append(icon,copy,node('span','wm-tavern-chevron','›'));button.disabled=true;actions.append(button);
   }
   status.textContent='Prestations en attente de raccordement au moteur d’effets.';
  }catch(e){if(!signal.aborted)status.textContent=e.message;}
 }
 return {open,close};
}
