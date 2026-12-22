// Shared gallery for the event illustration library.
export async function attachIllustrationGallery({container,api,active=()=>true,onSelect=null,manage=false}){
 let entries=await api('/api/event-illustrations');
 if(!active())return;
 const node=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
 const section=node('section');section.className='event-illustration-library';
 const filters=node('div');filters.className='event-illustration-filters';
 const search=node('input');search.type='search';search.placeholder='Rechercher une illustration';search.setAttribute('aria-label','Rechercher une illustration');
 const category=node('select');category.setAttribute('aria-label','Catégorie');category.add(new Option('Toutes les catégories',''));
 for(const value of [...new Set(entries.map(e=>e.category))].sort())category.add(new Option(value,value));
 const archived=node('input');archived.type='checkbox';const archiveLabel=node('label','Afficher les archives');archiveLabel.prepend(archived);
 filters.append(search,category,archiveLabel);
 Object.assign(filters.style,{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'8px'});
 Object.assign(search.style,{flex:'1 1 240px',minWidth:'0',width:'auto'});
 Object.assign(archiveLabel.style,{whiteSpace:'nowrap',display:'inline-flex',alignItems:'center',gap:'6px'});
 const count=node('p');count.setAttribute('role','status');
 const gallery=node('div');gallery.className='event-illustration-grid';
 section.append(node('h3','Bibliothèque des illustrations'),filters,count,gallery);
 let busy=false;
 const feedback=node('p');feedback.setAttribute('role','status');section.append(feedback);
 async function mutate(path,method,data){
  if(busy)return;busy=true;feedback.textContent='Enregistrement…';
  try{await api(path,method,data);entries=await api('/api/event-illustrations');if(!active())return;
   const previous=category.value;category.replaceChildren(new Option('Toutes les catégories',''));
   for(const value of [...new Set(entries.map(e=>e.category))].sort())category.add(new Option(value,value));
   category.value=[...category.options].some(o=>o.value===previous)?previous:'';
   feedback.textContent='Modification enregistrée.';render();
  }catch(error){feedback.textContent=error.message??'Action non confirmée';}
  finally{busy=false;}
 }
 function edit(entry=null,action='import'){
  section.querySelector('[data-illustration-dialog]')?.remove();
  const dialog=node('dialog');dialog.dataset.illustrationDialog='';
  Object.assign(dialog.style,{width:'min(500px, calc(100vw - 32px))',maxWidth:'500px',maxHeight:'85vh',overflow:'auto',boxSizing:'border-box',padding:'20px',border:'1px solid #59616b',borderRadius:'10px',background:'#222830',color:'#f0f2f5'});
  dialog.addEventListener('close',()=>dialog.remove());
  const heading=node('h3',({import:'Importer une illustration',metadata:'Modifier une illustration',replace:'Remplacer une illustration',duplicate:'Dupliquer une illustration'})[action]);heading.id='event-illustration-dialog-title';dialog.setAttribute('aria-labelledby',heading.id);dialog.append(heading);
  if(entry?.available){const img=node('img');img.src=entry.src;img.alt=entry.name;Object.assign(img.style,{display:'block',width:'100%',aspectRatio:'3 / 1',objectFit:'contain',marginBlock:'12px',borderRadius:'5px'});dialog.append(img);}
  const status=node('p');status.setAttribute('role','status');
  const form=node('form');form.dataset.illustrationForm='';Object.assign(form.style,{display:'grid',gap:'12px',margin:'0'});
  const fields={};
  for(const [key,label,value] of [['code','Code',action==='duplicate'?'':entry?.code??''],['name','Nom',entry?.name??''],['category','Catégorie',entry?.category??'']]){
   if(action==='replace'||(action==='metadata'&&key==='code'))continue;
   const wrapper=node('label',label);const input=node('input');input.required=true;input.value=value;input.maxLength=key==='code'?80:key==='name'?160:80;
   if(key==='code')input.pattern='[a-z][a-z0-9_]{0,79}';
   Object.assign(wrapper.style,{display:'grid',gap:'5px'});Object.assign(input.style,{width:'100%',boxSizing:'border-box'});fields[key]=input;wrapper.append(input);form.append(wrapper);
  }
  let file;
  if(['import','replace'].includes(action)){file=node('input');file.type='file';file.accept='.webp,image/webp';file.required=true;file.setAttribute('aria-label','Illustration WebP');form.append(file);}
  const save=node('button','Enregistrer');save.type='submit';const cancel=node('button','Annuler');cancel.type='button';cancel.onclick=()=>dialog.close();const actions=node('div');Object.assign(actions.style,{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'});for(const b of [save,cancel])Object.assign(b.style,{width:'100%',margin:'0'});actions.append(save,cancel);form.append(status,actions);
  dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
  form.onsubmit=async event=>{
   event.preventDefault();if(busy||save.disabled)return;save.disabled=true;cancel.disabled=true;status.textContent='Enregistrement…';
   try{
    const data=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()]));
    if(file){const selected=file.files[0];if(!selected||selected.size>8*1024*1024)throw Error('Fichier WebP de 8 Mio maximum requis');
     data.base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Lecture du fichier impossible'));reader.readAsDataURL(selected);});}
    if(!active())return;
    const base='/api/event-illustrations'+(entry?'/'+encodeURIComponent(entry.code):'');
    await mutate(base+(['replace','duplicate'].includes(action)?'/'+action:''),['metadata','replace'].includes(action)?'PUT':'POST',data);
    if(feedback.textContent==='Modification enregistrée.')dialog.close();else status.textContent=feedback.textContent;
   }catch(error){status.textContent=error.message;}finally{save.disabled=false;cancel.disabled=false;}
  };
  dialog.append(form);section.append(dialog);dialog.showModal();form.querySelector('input')?.focus();
 }
 if(manage){const add=node('button','Importer une illustration');add.type='button';add.onclick=()=>edit();filters.append(add);}
 function render(){
  const query=search.value.trim().toLocaleLowerCase('fr');
  const visible=entries.filter(e=>(archived.checked||!e.archived)&&(!category.value||e.category===category.value)&&(!query||[e.name,e.code,e.category].some(v=>String(v).toLocaleLowerCase('fr').includes(query))));
  gallery.replaceChildren();count.textContent=visible.length+' illustration(s)';
  for(const entry of visible){
   const card=node('article');card.className='event-illustration-card';
   Object.assign(card.style,{display:'flex',flexDirection:'column',minWidth:'0'});
   const preview=node('div');preview.className='event-illustration-preview';
   const missing=()=>preview.replaceChildren(node('span','Illustration indisponible'));
   if(entry.available){const img=node('img');img.alt=entry.name;img.width=1536;img.height=512;img.loading='lazy';img.addEventListener('error',missing,{once:true});img.src=entry.src;preview.append(img);}else missing();
   card.append(preview,node('h4',entry.name),node('p',entry.code+' · '+entry.category),node('p',(entry.usages?.length??0)+' utilisation(s)'+(entry.archived?' · Archivée':'')+(entry.protected?' · Protégée':'')));
   if(entry.usages?.length){const details=node('details');details.append(node('summary','Voir les utilisations'));const list=node('ul');for(const usage of entry.usages)list.append(node('li',usage.usage_type+' : '+usage.code));details.append(list);card.append(details);}
   if(onSelect&&!entry.archived){const select=node('button','Sélectionner');select.type='button';select.onclick=()=>onSelect(entry);card.append(select);}
   if(manage){
    const commands=node('div');commands.className='event-illustration-commands';
    Object.assign(commands.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'6px',marginTop:'auto',paddingTop:'8px'});
    const button=(label,handler,disabled=false)=>{const b=node('button',label);b.type='button';b.disabled=disabled;b.onclick=handler;Object.assign(b.style,{width:'100%',minWidth:'0',margin:'0',paddingInline:'4px',boxSizing:'border-box'});if(label==='Supprimer')b.style.gridColumn='1 / -1';commands.append(b);};
    const base='/api/event-illustrations/'+encodeURIComponent(entry.code);
    button('Modifier',()=>edit(entry,'metadata'));
    button('Remplacer',()=>edit(entry,'replace'));
    button('Dupliquer',()=>edit(entry,'duplicate'),!entry.available);
    button(entry.archived?'Restaurer':'Archiver',()=>mutate(base+'/archive','PUT',{archived:!entry.archived}),entry.protected);
    button('Supprimer',()=>{if(confirm('Supprimer cette illustration du catalogue ?'))void mutate(base,'DELETE');},entry.protected||!!entry.usages?.length);
    card.append(commands);
   }
   gallery.append(card);
  }
 }
 search.addEventListener('input',render);category.addEventListener('change',render);archived.addEventListener('change',render);
 container.append(section);render();return section;
}
