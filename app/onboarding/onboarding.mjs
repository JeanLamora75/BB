import {state,element} from '/static/roughby-module-ui.mjs';
const raceLabels={human:'Humains',elf:'Elfes',dwarf:'Nains',orc:'Orques'};
const posLabels={lineman:'Trois-quarts',thrower:'Lanceur',catcher:'Receveur',blitzer:'Blitzeur',blocker:'Bloqueur',runner:'Coureur'};
let stop=()=>{};
export async function mount({root,signal,navigate,request}){
 stop();let timer=null,listener=null,ended=false,submitting=false,step=0,selection={managerName:'',race:'',destinationId:''},data;
 const path='/api/club-initialization';
 const clean=()=>{clearTimeout(timer);if(listener){window.removeEventListener('message',listener);listener=null;}};
 stop=()=>{ended=true;clean();};signal.addEventListener('abort',stop,{once:true});
 const inactive=()=>ended||signal.aborted;
 const get=async()=>await (await request(path)).json();
 const act=(label,fn)=>{const b=element('button',label);b.type='button';b.addEventListener('click',fn);return b;};
 const submit=async input=>{
  if(submitting||inactive())return;submitting=true;render({...data,state:'pending'});
  try{const response=await request(path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...input,csrf:data.csrf}).toString()});
   if(inactive())return;const result=await response.json();data={...data,...result};render(data);
  }catch{if(!inactive()){data=await get().catch(()=>({...data,state:'failed'}));if(data.state==='new')data={...data,error:'La demande a été refusée. Vérifiez vos choix et réessayez.'};render(data);}}finally{submitting=false;}
 };
 const update=async()=>{if(inactive())return;try{data=await get();render(data);}catch{if(!inactive())timer=setTimeout(update,2500);}};
 const stepTitle=['Identité du manager','Race','Village','Confirmation'];
 function render(model){
  if(inactive())return;clean();
  if(model.state==='completed'){
   const club=model.club;if(!club){state(root,'Club fondé','Vous pouvez rejoindre votre bureau.').append(act('Accéder au bureau',()=>location.assign('/game/office')));return;}
   const panel=state(root,'Bienvenue '+club.manager_name,'Votre club est fondé.');
   panel.append(element('h2',club.name),element('p',`${club.short_name??''} · ${raceLabels[club.race_id]??''} · ${club.village??''}`),element('p',`${club.treasury??'—'} PO · ${club.players?.length??0} joueurs`));
   if(club.banner_config){const img=element('img');img.src='/api/club-banner';img.alt='Bannière du club';img.className='founding-banner';panel.append(img);}
   const list=element('ul',undefined,'founding-roster');for(const p of club.players??[]){const li=element('li');const img=element('img');img.src='/api/club-portrait/'+encodeURIComponent(p.id);img.alt='';img.loading='lazy';li.append(img,element('strong',`${p.first_name} ${p.last_name??''}`),element('span',posLabels[p.position_id]??p.position_id));list.append(li);}panel.append(list,act('Accéder au bureau',()=>location.assign('/game/office')));return;
  }
  if(model.state==='pending'||model.state==='generating'||model.state==='failed'){
   const failed=model.state==='failed';const panel=state(root,failed?'Génération interrompue':'Votre club prend forme',failed?'Votre demande est conservée. La reprise ne relance pas le tirage.':'La fondation est en cours. Les états sont confirmés par le serveur.');
   if(failed&&model.diagnostic){const note=element('p',model.diagnostic.message+' ('+model.diagnostic.code+')','status-note');note.setAttribute('role','alert');panel.append(note);}
   if(model.progress)panel.append(element('p',`${model.progress.players} joueurs préparés · ${model.progress.portraits} portraits vérifiés`));
   if(failed||!submitting)panel.append(act(failed?'Reprendre':'Vérifier ou reprendre',()=>submit({resume:'true'})));
   if(!failed)timer=setTimeout(update,2000);return;
  }
  if(model.state!=='new'){state(root,'Initialisation indisponible','Réessayez plus tard.');return;}
  const panel=element('section',undefined,'panel founding-panel');root.replaceChildren(panel);panel.append(element('p',`Étape ${step+1} sur 4`,'muted'),element('h1',stepTitle[step]));
  const error=element('p',model.error,'status-note');error.setAttribute('role','alert');
  const next=()=>{if(step===0&&!selection.managerName.trim()){error.textContent='Saisissez le nom du manager.';return;}if(step===1&&!selection.race){error.textContent='Choisissez une race.';return;}if(step===2&&!selection.destinationId){error.textContent='Choisissez un village.';return;}step++;render(model);};
  if(step===0){const label=element('label','Nom du manager');const field=element('input');field.type='text';field.maxLength=100;field.required=true;field.autocomplete='name';field.value=selection.managerName;field.addEventListener('input',()=>selection.managerName=field.value);label.append(field);panel.append(label);}
  if(step===1){const group=element('div',undefined,'founding-races');for(const [race,positions] of Object.entries(model.config.races)){const b=act(raceLabels[race],()=>{selection.race=race;render(model);});b.className='founding-race';b.setAttribute('aria-pressed',String(selection.race===race));b.append(element('small',Object.keys(positions).map(p=>posLabels[p]??p).join(' · ')));group.append(b);}panel.append(group);}
  if(step===2){
   const selected=element('p',model.destinations.find(d=>d.id===selection.destinationId)?.label??'Aucun village choisi');selected.setAttribute('role','status');
   const label=element('label','Rechercher un village');const field=element('input');field.type='search';label.append(field);
   const list=element('select');list.setAttribute('aria-label','Village');const populate=()=>{const placeholder=element('option','Choisir…');placeholder.value='';list.replaceChildren(placeholder);for(const d of model.destinations.filter(d=>d.category==='P'&&(d.label.toLocaleLowerCase().includes(field.value.toLocaleLowerCase())||d.id===selection.destinationId))){const opt=element('option',d.label);opt.value=d.id;list.append(opt);}list.value=selection.destinationId;};populate();field.addEventListener('input',populate);list.addEventListener('change',()=>{selection.destinationId=list.value;selected.textContent=model.destinations.find(d=>d.id===list.value)?.label??'Aucun village choisi';});
   const frame=element('iframe');frame.title='World Map — choisir l’implantation';frame.src='/app/world/index.html?founding=1';frame.className='founding-map';frame.setAttribute('sandbox','allow-scripts allow-same-origin');
   listener=e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='roughby:founding-destination')return;const village=model.destinations.find(d=>d.id===e.data.id&&d.category==='P');if(!village){error.textContent='Seuls les villages sont admissibles.';return;}error.textContent='';selection.destinationId=village.id;field.value='';populate();selected.textContent=village.label;};window.addEventListener('message',listener);panel.append(label,list,selected,frame);
  }
  if(step===3){const village=model.destinations.find(d=>d.id===selection.destinationId);panel.append(element('p',selection.managerName),element('p',raceLabels[selection.race]),element('p',village?.label),element('p',`${model.config.size} joueurs · ${model.config.treasury} PO · Création ${model.config.creationCost} PO`),element('p','Le nom, l’abréviation, la bannière, les couleurs et les joueurs seront générés automatiquement. Les choix seront définitifs.'));}
  const actions=element('div',undefined,'founding-actions');if(step>0)actions.append(act('Retour',()=>{step--;render(model);}));actions.append(step===3?act('Fonder mon club',()=>submit(selection)):act('Continuer',next));panel.append(error,actions);
 }
 try{data=await get();render(data);}catch{if(!inactive())state(root,'Initialisation indisponible','La fondation du club n’est pas encore accessible.');}
}
export function unmount(){stop();}
