export function attachClubConfig({button,dialog,api}){
 const path='/api/club-initialization-config',form=dialog.querySelector('form'),fields=dialog.querySelector('[data-fields]'),status=dialog.querySelector('[data-status]'),save=form.querySelector('button[type=submit]');
 let config=null, busy=false, inputs=[];
 const labels={human:'Humains',elf:'Elfes',dwarf:'Nains',orc:'Orques'};
 const heading=text=>{const h=document.createElement('h3');h.textContent=text;fields.append(h);};
 const number=(label,value,min,max,set)=>{
  const l=document.createElement('label'),input=document.createElement('input');l.textContent=label;input.type='number';input.min=min;input.max=max;input.step='1';input.required=true;input.value=value;l.append(input);fields.append(l);inputs.push([input,set]);
 };
 const render=()=>{
  fields.replaceChildren();inputs=[];
  heading('Ressources initiales');number('Trésorerie (PO)',config.resources.treasury,0,2147483647,(c,n)=>c.resources.treasury=n);
  const p=document.createElement('p');p.textContent='Fan Factor, réputation, personnel, infrastructures, inventaire et équipements : non renseignés (en attente de validation fonctionnelle).';fields.append(p);
  heading('Règles initiales');const rules=document.createElement('p');rules.textContent='16 joueurs masculins, monoraciaux, création gratuite ; villages uniquement. Ces invariants sont protégés.';fields.append(rules);
  for(const [race,positions] of Object.entries(config.races)){
   heading(labels[race]);for(const [position,limits] of Object.entries(positions)){
    number(position+' — minimum',limits.min,1,16,(c,n)=>c.races[race][position].min=n);
    number(position+' — maximum',limits.max,1,16,(c,n)=>c.races[race][position].max=n);
   }
  }
 };
 button.addEventListener('click',async()=>{
  if(dialog.open)return;config=null;save.disabled=true;fields.replaceChildren();status.textContent='Chargement…';dialog.showModal();
  try{const data=await api(path);config=data.parameters;render();status.textContent='Les modifications ne concernent que les futures demandes.';save.disabled=false;}catch(e){status.textContent=e.message;}
 });
 dialog.querySelector('[data-close]').onclick=()=>{if(!busy)dialog.close();};
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!config||busy||!form.reportValidity())return;
  const next=structuredClone(config);for(const [input,set] of inputs)set(next,input.valueAsNumber);
  busy=true;save.disabled=true;try{const data=await api(path,'PUT',next);config=data.parameters;render();status.textContent='Configuration enregistrée.';}catch(e){status.textContent=e.message;}finally{busy=false;save.disabled=false;}
 });
}
