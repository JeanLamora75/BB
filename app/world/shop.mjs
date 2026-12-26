const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;};
const money=value=>new Intl.NumberFormat('fr-FR').format(value)+' PO';
const asset=(base,name)=>typeof name==='string'&&/^[a-zA-Z0-9_-]+\.webp$/.test(name)?base+name:null;
const shopTheme=place=>{const key=place.iconCode;return key==='apothecary'?['Apothicaire','Remèdes et Potions','apothecary']:key==='blacksmith'?['Forge','Armes et Équipements','blacksmith']:key==='black_market'?['Marché noir','Marchandises','black-market']:['Échoppe','Marchandises',null];};
const coin=()=>new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#70421d" stroke-width="2.5"><path d="M28 13v24c0 10 29 10 29 0V13" fill="#d99a29"/><ellipse cx="42.5" cy="13" rx="14.5" ry="6" fill="#ffe09a"/><path d="M28 21c0 8 29 8 29 0M28 29c0 8 29 8 29 0" fill="none"/><path d="M6 34v17c0 10 32 10 32 0V34" fill="#e6ac3b"/><ellipse cx="22" cy="34" rx="16" ry="7" fill="#ffe5a0"/><path d="M6 42c0 9 32 9 32 0" fill="none"/></g></svg>','image/svg+xml').documentElement;
export function createShopView({map,onPurchase=()=>{}}){
 let view=null,controller=null,previousFocus=null,pending=null;
 const close=()=>{if(pending||!view)return;controller?.abort();view?.remove();view=null;map.hidden=false;const heading=document.querySelector('.wm-player-heading');if(heading)heading.textContent='Monde / Voyages';previousFocus?.focus();};
 async function open(place){
  if(view)return;
  previousFocus=document.activeElement;controller=new AbortController();
  const signal=controller.signal;
  view=el('section','wm-shop');map.after(view);map.hidden=true;
  const [category,catalogueTitle,family]=shopTheme(place);const heading=document.querySelector('.wm-player-heading');if(heading)heading.textContent='Monde / Voyages / '+category;
  const header=el('header','wm-shop-header'),title=el('h2','',place.name);header.append(title);view.append(header);title.tabIndex=-1;
  const status=el('p','wm-shop-status','Chargement du catalogue…');status.setAttribute('role','status');view.append(status);title.focus();
  try{
   const response=await fetch('/api/commerce/catalogue?'+new URLSearchParams({placeId:place.id}),{credentials:'same-origin',cache:'no-store',signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Catalogue indisponible');
   if(signal.aborted)return;
   title.textContent=data.name||place.name;status.textContent='';
   const body=el('div','wm-shop-body'),art=el('div','wm-shop-art'),catalogue=el('div','wm-shop-catalogue');
   const fallback=family?'/assets/places/'+family+'-interior-01.webp':null;const illustration=asset('/assets/places/',data.illustration)||fallback;
   if(illustration){const img=el('img');img.src=illustration;img.alt='';img.onerror=()=>{if(fallback&&!img.src.endsWith(fallback))img.src=fallback;else img.remove();};art.append(img);}
   if(data.description)art.append(el('p','',data.description));
   catalogue.append(el('h3','wm-shop-catalogue-title',catalogueTitle));
   const list=el('div','wm-shop-list');list.tabIndex=0;list.setAttribute('aria-label','Articles disponibles : '+data.offers.length);
   const viewport=el('div','wm-shop-viewport'),rail=el('div','wm-shop-rail'),up=el('button','wm-shop-scroll-arrow','▲'),down=el('button','wm-shop-scroll-arrow','▼'),track=el('div','wm-shop-track'),thumb=el('div','wm-shop-thumb');
   up.type=down.type='button';up.setAttribute('aria-label','Défiler vers le haut');down.setAttribute('aria-label','Défiler vers le bas');track.append(thumb);rail.append(up,track,down);viewport.append(list,rail);catalogue.append(viewport);body.append(art,catalogue);view.append(body);
   const syncScroll=()=>{const max=Math.max(0,list.scrollHeight-list.clientHeight);const height=track.clientHeight;const size=max?Math.min(height,Math.max(24,height*list.clientHeight/list.scrollHeight)):height;thumb.style.height=size+'px';thumb.style.transform='translateY('+(max?(height-size)*list.scrollTop/max:0)+'px)';up.disabled=list.scrollTop<=1;down.disabled=list.scrollTop>=max-1;};
   const step=direction=>list.scrollBy({top:direction*(list.querySelector('.wm-shop-item')?.offsetHeight||80),behavior:'smooth'});
   up.onclick=()=>step(-1);down.onclick=()=>step(1);list.addEventListener('scroll',syncScroll,{passive:true,signal});
   let drag=null;track.addEventListener('pointerdown',event=>{if(event.button!==0)return;const rect=track.getBoundingClientRect();const offset=event.target===thumb?event.clientY-thumb.getBoundingClientRect().top:thumb.offsetHeight/2;drag={id:event.pointerId,offset};track.setPointerCapture(event.pointerId);const travel=rect.height-thumb.offsetHeight;if(travel>0)list.scrollTop=(event.clientY-rect.top-offset)/travel*(list.scrollHeight-list.clientHeight);});
   track.addEventListener('pointermove',event=>{if(drag?.id!==event.pointerId)return;const rect=track.getBoundingClientRect(),travel=rect.height-thumb.offsetHeight;if(travel>0)list.scrollTop=(event.clientY-rect.top-drag.offset)/travel*(list.scrollHeight-list.clientHeight);});
   track.addEventListener('lostpointercapture',()=>{drag=null;});
   const observer=new ResizeObserver(syncScroll);observer.observe(list);observer.observe(track);signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
   const buttons=[];
   function update(){for(const {button,offer} of buttons)button.disabled=!!pending||Number(data.treasury)<offer.price;}
   for(const offer of data.offers){
    const row=el('article','wm-shop-item'),copy=el('div','wm-shop-copy'),buy=el('button','wm-shop-buy','Acheter');
    const icon=asset('/assets/items/',offer.icon);const iconSlot=el('div','wm-shop-icon');if(icon){const img=el('img');img.src=icon;img.alt='';img.onerror=()=>img.remove();iconSlot.append(img);}row.append(iconSlot);
    copy.append(el('strong','',offer.name));if(offer.description)copy.append(el('p','',offer.description));else if(offer.kind==='consumable'||offer.kind==='equipment')copy.append(el('p','',offer.kind==='consumable'?'Consommable':'Équipement'));const price=el('span','wm-shop-price');price.append(coin(),el('span','',money(offer.price)));
    buy.type='button';row.append(copy,price,buy);list.append(row);buttons.push({button:buy,offer});
    buy.onclick=()=>{
     if(pending)return;
     const dialog=el('dialog','wm-shop-confirm');dialog.append(el('h3','','Confirmer l’achat'),el('p','',offer.name+' — '+money(offer.price)));
     const cancel=el('button','','Annuler'),confirm=el('button','wm-shop-buy','Confirmer');cancel.type=confirm.type='button';dialog.append(cancel,confirm);view.append(dialog);
     cancel.onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});
     confirm.onclick=async()=>{
      if(pending)return;dialog.close();pending={commandId:crypto.randomUUID(),placeId:place.id,itemCode:offer.itemCode,price:String(offer.price),quantity:'1',csrf:data.csrf};update();
      let submitting=false;
      async function submit(){
       if(submitting||!pending)return;
       submitting=true;
       status.textContent='Achat en cours…';
       try{
        const response=await fetch('/api/commerce/purchase',{method:'POST',credentials:'same-origin',cache:'no-store',body:new URLSearchParams(pending)});
        const result=await response.json();
        if(!response.ok){if(!result.definitive)throw Error('Résultat non confirmé');pending=null;status.textContent=result.error||'Achat refusé';update();return;}
        pending=null;data.treasury=result.treasury;status.textContent='Achat effectué.';
        for(const event of result.events??[]){const delta=Number(event.treasuryDelta);if(Number.isFinite(delta))status.append(el('span','wm-shop-event',' · Événement : '+(delta===0?'aucune variation de trésorerie':(delta>0?'+':'−')+money(Math.abs(delta)))));}
        update();onPurchase(result);
       }catch{status.textContent='Résultat non confirmé. ';const retry=el('button','','Réessayer');retry.type='button';retry.onclick=submit;status.append(retry);}finally{submitting=false;}
      }
      await submit();
     };
     dialog.showModal();
    };
   }
   if(!data.offers.length)list.append(el('p','','Aucun objet disponible.'));
   update();syncScroll();
  }catch(error){if(!signal.aborted)status.textContent=error.message;}
 }
 return {open,close,isOpen:()=>!!view};
}
