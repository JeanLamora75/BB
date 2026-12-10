export function attachLaboratory({panel,api,status}){
 const q=k=>panel.querySelector('[data-'+k+']');let busy=false;
 const prefix=q('prefix');prefix.value=localStorage.getItem('bb-lab-session')??'';
 function show(p){prefix.value=p.prefix;localStorage.setItem('bb-lab-session',p.prefix);q('state').textContent='Santé '+p.state.health+' · Force '+p.strength+' · Réputation '+p.state.reputation+' · Trésorerie '+p.state.treasury+' PO · Potions '+p.stock+' · Talisman '+(p.talisman.equipped?'équipé':'retiré');q('detail').textContent=JSON.stringify({blessures:p.state.active,talisman:p.talisman,contrats:p.contracts,matchs:p.matches,notifications:p.notifications,raison:p.reason,trace:p.trace},null,2);}
 async function run(action){if(busy)return;busy=true;const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{const p=await api('/api/laboratory','POST',{action,prefix:prefix.value,date:q('date').value,force:q('force').checked,face:q('face').value?Number(q('face').value):null,match:Number(q('match').value),factKey:q('fact').value,homologated:q('homologated').checked});show(p);}catch(e){status(e.message,true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);}}
 for(const b of panel.querySelectorAll('[data-action]'))b.onclick=()=>run(b.dataset.action);
}
