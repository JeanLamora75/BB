// Shared gallery for the event illustration library.
export async function attachIllustrationGallery({container,api,active=()=>true,onSelect=null}){
 const entries=await api('/api/event-illustrations');
 if(!active())return;
 const node=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
 const section=node('section');section.className='event-illustration-library';
 const filters=node('div');filters.className='event-illustration-filters';
 const search=node('input');search.type='search';search.placeholder='Rechercher une illustration';search.setAttribute('aria-label','Rechercher une illustration');
 const category=node('select');category.setAttribute('aria-label','Catégorie');category.add(new Option('Toutes les catégories',''));
 for(const value of [...new Set(entries.map(e=>e.category))].sort())category.add(new Option(value,value));
 const archived=node('input');archived.type='checkbox';const archiveLabel=node('label','Afficher les archives');archiveLabel.prepend(archived);
 filters.append(search,category,archiveLabel);
 const count=node('p');count.setAttribute('role','status');
 const gallery=node('div');gallery.className='event-illustration-grid';
 section.append(node('h3','Bibliothèque des illustrations'),filters,count,gallery);
 function render(){
  const query=search.value.trim().toLocaleLowerCase('fr');
  const visible=entries.filter(e=>(archived.checked||!e.archived)&&(!category.value||e.category===category.value)&&(!query||[e.name,e.code,e.category].some(v=>String(v).toLocaleLowerCase('fr').includes(query))));
  gallery.replaceChildren();count.textContent=visible.length+' illustration(s)';
  for(const entry of visible){
   const card=node('article');card.className='event-illustration-card';
   const preview=node('div');preview.className='event-illustration-preview';
   const missing=()=>preview.replaceChildren(node('span','Illustration indisponible'));
   if(entry.available){const img=node('img');img.alt=entry.name;img.width=1536;img.height=512;img.loading='lazy';img.addEventListener('error',missing,{once:true});img.src=entry.src;preview.append(img);}else missing();
   card.append(preview,node('h4',entry.name),node('p',entry.code+' · '+entry.category),node('p',(entry.usages?.length??0)+' utilisation(s)'+(entry.archived?' · Archivée':'')+(entry.protected?' · Protégée':'')));
   if(entry.usages?.length){const details=node('details');details.append(node('summary','Voir les utilisations'));const list=node('ul');for(const usage of entry.usages)list.append(node('li',usage.usage_type+' : '+usage.code));details.append(list);card.append(details);}
   if(onSelect&&!entry.archived){const select=node('button','Sélectionner');select.type='button';select.onclick=()=>onSelect(entry);card.append(select);}
   gallery.append(card);
  }
 }
 search.addEventListener('input',render);category.addEventListener('change',render);archived.addEventListener('change',render);
 container.append(section);render();return section;
}
