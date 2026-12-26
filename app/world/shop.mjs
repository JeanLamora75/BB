const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node;};
const money=value=>new Intl.NumberFormat('fr-FR').format(value)+' PO';
const asset=(base,name)=>typeof name==='string'&&/^[a-zA-Z0-9_-]+\.webp$/.test(name)?base+name:null;
export function createShopView({map,onPurchase=()=>{}}){
 let view=null,controller=null,previousFocus=null,pending=null;
 const close=()=>{if(pending||!view)return;controller?.abort();view?.remove();view=null;map.hidden=false;previousFocus?.focus();};
 async function open(place){
  if(view)return;
  previousFocus=document.activeElement;controller=new AbortController();
  const signal=controller.signal;
  view=el('section','wm-shop');map.after(view);map.hidden=true;
  const header=el('header','wm-shop-header'),back=el('button','wm-shop-back','Retour à la carte'),title=el('h2','',place.name);
  back.type='button';back.onclick=close;header.append(back,title);view.append(header);
  const status=el('p','wm-shop-status','Chargement du catalogue…');status.setAttribute('role','status');view.append(status);back.focus();
  try{
   const response=await fetch('/api/commerce/catalogue?'+new URLSearchParams({placeId:place.id}),{credentials:'same-origin',cache:'no-store',signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Catalogue indisponible');
   if(signal.aborted)return;
   title.textContent=data.name||place.name;status.textContent='';
   const body=el('div','wm-shop-body'),art=el('div','wm-shop-art'),catalogue=el('div','wm-shop-catalogue');
   const illustration=asset('/assets/places/',data.illustration);
   if(illustration){const img=el('img');img.src=illustration;img.alt='';img.onerror=()=>img.remove();art.append(img);}
   if(data.description)art.append(el('p','',data.description));
   const treasury=el('p','wm-shop-treasury',money(data.treasury));catalogue.append(treasury);
   const list=el('div','wm-shop-list');catalogue.append(list);body.append(art,catalogue);view.append(body);
   const buttons=[];
   function update(){for(const {button,offer} of buttons)button.disabled=!!pending||Number(data.treasury)<offer.price;back.disabled=!!pending;}
   for(const offer of data.offers){
    const row=el('article','wm-shop-item'),copy=el('div','wm-shop-copy'),buy=el('button','wm-shop-buy','Acheter');
    const icon=asset('/assets/items/',offer.icon);if(icon){const img=el('img');img.src=icon;img.alt='';img.onerror=()=>img.remove();row.append(img);}
    copy.append(el('strong','',offer.name));if(offer.description)copy.append(el('p','',offer.description));else if(offer.kind==='consumable'||offer.kind==='equipment')copy.append(el('p','',offer.kind==='consumable'?'Consommable':'Équipement'));copy.append(el('span','wm-shop-price',money(offer.price)));
    buy.type='button';row.append(copy,buy);list.append(row);buttons.push({button:buy,offer});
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
        pending=null;data.treasury=result.treasury;treasury.textContent=money(result.treasury);status.textContent='Achat effectué.';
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
   update();
  }catch(error){if(!signal.aborted)status.textContent=error.message;}
 }
 return {open,close,isOpen:()=>!!view};
}
