export function attachRecruitment({panel,api}){
 const form=panel.querySelector('form'),fields=panel.querySelector('[data-fields]'),status=panel.querySelector('[data-status]'),save=form.querySelector('button[type=submit]');
 let busy=false,data=null;
 const labels={human:'Humains',elf:'Elfes',dwarf:'Nains',orc:'Orques'};
 const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const date=v=>v?new Date(v).toLocaleString('fr-FR'):'—';
 function render(){
  fields.replaceChildren();
  for(const [key,label,min,max,step] of [['size','Joueurs proposés par race',1,Number.MAX_SAFE_INTEGER,'1'],['renewalHours','Période de renouvellement (heures réelles)',0.000001,undefined,'any'],['renewalPercent','Pourcentage renouvelé',0,100,'1']]){
   const l=node('label',label),input=node('input');input.name=key;input.type='number';input.min=min;if(max!==undefined)input.max=max;input.step=step;input.required=true;input.value=data.config[key];l.append(input);fields.append(l);
  }
  const table=panel.querySelector('tbody');table.replaceChildren();
  for(const race of data.races){
   const section=node('tr'),h=node('th',labels[race.raceId]??race.raceId);section.append(h);
   if(race.error){const cell=node('td','Diagnostic indisponible : '+race.error);cell.colSpan=6;section.append(cell);}
   else{
    for(const value of [race.free,race.proposed,race.pending,date(race.lastRenewalAt),date(race.nextRenewalAt)])section.append(node('td',String(value)));
    const force=node('button','Renouveler cette race');force.type='button';force.className='secondary';
    force.onclick=()=>{if(!busy&&window.confirm('Forcer le renouvellement du marché : '+h.textContent+' ?'))run(()=>api('/api/recruitment/renew','POST',{raceId:race.raceId}),r=>r.deferred?'Renouvellement différé : remplacement en attente.':'Renouvellement demandé.');};
    const cell=node('td');cell.append(force);section.append(cell);
   }
   table.append(section);
  }
 }
 async function run(action,message){
  if(busy)return;busy=true;save.disabled=true;for(const e of panel.querySelectorAll('input,button[data-force],tbody button'))e.disabled=true;status.textContent='Traitement…';
  try{data=await action();render();status.textContent=message(data);}
  catch(e){status.textContent=e.message;}
  finally{busy=false;save.disabled=!data;for(const e of panel.querySelectorAll('input,button[data-force],tbody button'))e.disabled=false;}
 }
 button.onclick=()=>{if(dialog.open)return;data=null;fields.replaceChildren();dialog.showModal();run(()=>api('/api/recruitment'),()=> 'Configuration du marché partagé.');};
 panel.querySelector('[data-close]').onclick=()=>{if(!busy)dialog.close();};
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 form.addEventListener('submit',e=>{e.preventDefault();if(!data||busy||!form.reportValidity())return;const input=Object.fromEntries([...fields.querySelectorAll('input')].map(e=>[e.name,e.valueAsNumber]));run(()=>api('/api/recruitment','POST',input),r=>r.failures?.length?'Configuration enregistrée ; actualisation incomplète : '+r.failures.map(x=>x.raceId).join(', '):'Configuration enregistrée.');});
 return {open,leave};
}
