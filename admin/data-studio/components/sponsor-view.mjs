// Catalogue Sponsors : présentation et sélection, sans mutation métier.
export function sponsorLogo(record){
 const box=document.createElement('span');box.className='sp-logo';
 const placeholder=document.createElement('span');placeholder.textContent=record.logo_file?'Aperçu indisponible':'Sans logo';
 box.append(placeholder);
 if(record.logo_file){
  const img=document.createElement('img');img.alt='';img.loading='eager';img.hidden=true;
  img.onload=()=>{img.hidden=false;placeholder.hidden=true;};
  img.onerror=()=>{img.hidden=true;placeholder.hidden=false;};
  img.src='/api/image-files/sponsors/'+encodeURIComponent(record.logo_file)+'/preview';box.append(img);
 }
 return box;
}
export function createSponsorView({area,table,api,labelFor,fieldDisplay,incomplete,edit,button,status}){
 const toolbar=document.createElement('div');toolbar.className='sp-view-toolbar';toolbar.hidden=true;
 const layout=document.createElement('div');layout.className='sp-workspace';table.before(layout);layout.append(table);
 const gallery=document.createElement('div');gallery.className='sp-gallery';gallery.hidden=true;layout.append(gallery);
 const inspector=document.createElement('section');inspector.className='sp-inspector';inspector.hidden=true;inspector.setAttribute('aria-label','Inspecteur du sponsor');layout.append(inspector);
 const count=document.createElement('span');count.className='hint';
 let mode='table',selected=null,rows=[],generation=0,active=false,origin=null;
 const list=button('Catalogue',()=>{mode='table';paint();});
 const cards=button('Galerie',()=>{mode='gallery';paint();});
 toolbar.append(list,cards,count);layout.before(toolbar);
 function text(tag,value){const node=document.createElement(tag);node.textContent=value;return node;}
 function select(r){origin=document.activeElement;selected=r.code;paint();inspect(r);const close=inspector.querySelector('button');close?.focus();}
 function paint(){
  table.hidden=active&&mode==='gallery';gallery.hidden=!active||mode!=='gallery';
  list.setAttribute('aria-pressed',String(mode==='table'));cards.setAttribute('aria-pressed',String(mode==='gallery'));
  count.textContent=rows.length+' sponsor(s)';
  for(const row of table.querySelectorAll('tr[data-sponsor-code]'))row.classList.toggle('sp-selected',row.dataset.sponsorCode===selected);
  gallery.replaceChildren();
  if(!active||mode!=='gallery')return;
  for(const r of rows){
   const b=button('',()=>select(r));b.className='sp-card secondary';b.dataset.sponsorCode=r.code;b.setAttribute('aria-pressed',String(selected===r.code));
   b.append(sponsorLogo(r),text('strong',labelFor('sponsors',r)),text('span',fieldDisplay(r.slogan_key,null,'slogan_key')||'Slogan non renseigné'),text('small',incomplete('sponsors',r)?'Informations manquantes':'Informations renseignées'));gallery.append(b);
  }
  if(!rows.length)gallery.append(text('p','Aucun sponsor à afficher.'));
 }
 async function inspect(r){
  const ticket=++generation;inspector.hidden=false;inspector.replaceChildren();
  const heading=document.createElement('div');heading.className='sp-inspector-heading';
  heading.append(text('h2','Sponsor'),button('Fermer',()=>{const code=selected;selected=null;generation++;inspector.hidden=true;paint();const target=origin?.isConnected?origin:[...gallery.querySelectorAll('button'),...table.querySelectorAll('.sp-name')].find(b=>b.dataset.sponsorCode===code);(target??list).focus();}));
  inspector.append(heading,sponsorLogo(r),text('h3',labelFor('sponsors',r)));
  const dl=document.createElement('dl');
  for(const [label,value] of [['Slogan',fieldDisplay(r.slogan_key,null,'slogan_key')],['Description',fieldDisplay(r.description_key,null,'description_key')],['Origine',fieldDisplay(r.origin_destination_id,{kind:'destination'},'origin_destination_id')],['Rayonnement',fieldDisplay(r.reach,{choices:true},'reach')],['Complétude',incomplete('sponsors',r)?'Informations manquantes':'Informations renseignées'],['Code',r.code]]){
   dl.append(text('dt',label),text('dd',value||'Non renseigné'));
  }
  inspector.append(dl,button('Modifier',()=>edit(r)),button('Dupliquer',()=>edit({...r,sourceCode:r.code,code:''},true)));
  const relations=text('div','Chargement des relations…');relations.className='sp-relations';inspector.append(text('h3','Relations directes'),relations);
  try{
   const groups=await api('/api/references/sponsors/'+encodeURIComponent(r.code)+'/dependencies');
   if(ticket!==generation||!active)return;
   relations.replaceChildren();
   if(!groups.length)relations.append(text('p','Aucune dépendance directe détectée.'));
   for(const g of groups)relations.append(text('p',g.label+' : '+g.codes.join(', ')+(g.truncated?' …':'')));
  }catch(e){if(ticket===generation)relations.textContent='Relations indisponibles : '+e.message;}
 }
 return {select,render(next,enabled){
  active=enabled;rows=enabled?next:[];
  toolbar.hidden=!enabled;layout.classList.toggle('sp-active',enabled);
  if(!enabled||!rows.some(r=>r.code===selected)){selected=null;generation++;inspector.hidden=true;}
  else if(!inspector.hidden)inspect(rows.find(r=>r.code===selected));
  paint();
 }};
}
