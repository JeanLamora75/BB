import {applyTactic,applicableSlots,isCustomized,placementStats} from '/static/roughby-tactics.mjs';
let leaveMessage='Quitter la composition sans enregistrer les modifications ?';
let dirty=false;
export function canLeave(){return !dirty||confirm(leaveMessage);}
export function unmount(){dirty=false;}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const fullName=p=>[p.first_name,p.last_name].filter(Boolean).join(' ');
const cell=(col,row)=>26*col+12-row;
function endzoneLetter(col,row){
 if(row!==12||col<3||col>=11)return null;
 const letter=el('span','END-ZONE'[col-3],'rb-endzone-letter');letter.setAttribute('aria-hidden','true');return letter;
}
export async function mount({root,signal,request,navigate}){
 dirty=false;
 const page=el('section',null,'rb-roster rb-lineup');root.replaceChildren(page);
 let data,locale;
 try{
  const [response,translation]=await Promise.all([request('/api/club/lineup'),fetch('/static/roughby-fr-tactics.json',{signal})]);
  if(!response.ok||!translation.ok)throw Error('Unavailable');
  data=await response.json();locale=await translation.json();
  if(!Array.isArray(data.catalog?.tactics)||!locale.ui)throw Error('Unavailable');
 }catch{if(!signal.aborted)page.append(el('p','Le référentiel tactique ou sa traduction est indisponible.'));return;}
 if(signal.aborted)return;
 const t=locale.ui;leaveMessage=t.leave;
 const byId=id=>data.catalog.tactics.find(item=>item.id===id);
 const tacticName=id=>locale.tactics[id]?.name??id;

 const header=el('div',null,'rb-roster-top'),nav=el('nav',null,'rb-roster-tabs');header.append(el('h1',t.heading),nav);page.append(header);
 for(const icon of ['team','formation','training','recruitment','contracts']){const label=t.tabs[icon];
  const b=el('button');const img=el('img');img.src='/static/roughby-icon-'+icon+'.svg';img.alt='';b.append(img,el('span',label));b.disabled=!['team','formation','training','recruitment'].includes(icon);
  if(icon==='formation')b.setAttribute('aria-current','page');if(icon==='team')b.onclick=()=>navigate('/game/team');if(icon==='training')b.onclick=()=>navigate('/game/team',{teamTab:'training'});if(icon==='recruitment')b.onclick=()=>navigate('/game/recruitment');nav.append(b);
 }
 const layout=el('div',null,'rb-lineup-layout');page.append(layout);
 const dictionaries={};await Promise.all(['positions','skills'].map(async kind=>{try{const r=await fetch('/static/roughby-fr-'+kind+'.json',{signal});if(r.ok)dictionaries[kind]=await r.json();}catch{}}));
 if(signal.aborted)return;
 let players=new Map(data.players.map(p=>[p.id,p]));
 const copy=v=>structuredClone(v);let saved=copy(data.lineup),draft=copy(saved),mode='offensive',selected=null,dragged=null,busy=false,message='';
 const unavailable=p=>p.injury_until&&Date.parse(p.injury_until)>Date.now();
 const position=p=>dictionaries.positions?.[p.position_id]?.name??p.position_id;
 const characteristics=p=>{
  const stats=el('span',null,'rb-lineup-player-stats');
  for(const [label,key] of [['MOU','ma'],['FOR','st'],['AGI','ag'],['ARM','av']]){const item=el('span',null,'rb-lineup-player-stat');item.append(el('small',label),el('strong',String(p[key]??'—')));stats.append(item);}
  return stats;
 };
 const skills=p=>el('span',Array.isArray(p.skills)?p.skills.map(id=>dictionaries.skills?.[String(id).toLowerCase().replace(/[\s_-]+/g,'')]?.name??id).join(' · ')||'Aucune compétence':'Compétences indisponibles','rb-lineup-player-skills');
 const signature=f=>JSON.stringify([f.tactic_id,[...f.starters].sort((a,b)=>a.player_id<b.player_id?-1:a.player_id>b.player_id?1:0).map(p=>[p.player_id,p.cell]),f.substitutes]);
 const changedMode=m=>signature(draft[m])!==signature(saved[m]);
 const updateDirty=()=>{dirty=changedMode('offensive')||changedMode('defensive');};
 const beforeUnload=e=>{if(dirty){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',beforeUnload,{signal});
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b;};
 const portrait=(p,size=64)=>{const img=el('img');img.src='/api/club-portrait/'+encodeURIComponent(p.id)+'?size='+size;img.alt='';img.draggable=false;return img;};
 const current=()=>draft[mode];
 const tooltip=el('div',null,'rb-lineup-player-tooltip');tooltip.id='rb-lineup-player-tooltip';tooltip.hidden=true;tooltip.setAttribute('role','tooltip');document.body.append(tooltip);
 let tipAnchor=null;
 function hidePlayerTooltip(){
  tipAnchor?.removeAttribute('aria-describedby');tipAnchor=null;tooltip.hidden=true;
 }
 function positionPlayerTooltip(){
  if(!tipAnchor?.isConnected){hidePlayerTooltip();return;}
  const anchor=tipAnchor.getBoundingClientRect(),width=tooltip.offsetWidth,height=tooltip.offsetHeight,gap=10;
  if(anchor.bottom<0||anchor.top>window.innerHeight||anchor.right<0||anchor.left>window.innerWidth){hidePlayerTooltip();return;}
  const preferred=anchor.right+gap+width<=window.innerWidth?anchor.right+gap:anchor.left-gap-width;
  tooltip.style.left=Math.max(8,Math.min(preferred,window.innerWidth-width-8))+'px';
  tooltip.style.top=Math.max(8,Math.min(anchor.top+(anchor.height-height)/2,window.innerHeight-height-8))+'px';
 }
 function showPlayerTooltip(p,node){
  if(dragged||busy||dialog.open)return;
  hidePlayerTooltip();tipAnchor=node;
  tooltip.replaceChildren(el('strong',fullName(p),'rb-lineup-tooltip-name'),el('span',position(p)+(unavailable(p)?' — '+t.unavailable:''),'rb-lineup-tooltip-position'),characteristics(p),skills(p));
  tooltip.hidden=false;node.setAttribute('aria-describedby',tooltip.id);positionPlayerTooltip();
 }
 function restorePlayerTooltip(){
  const p=players.get(selected),node=selected&&[...layout.querySelectorAll('button[data-cell][data-player]')].find(b=>b.dataset.player===selected);
  if(p&&node&&!dragged&&!busy&&!dialog.open)showPlayerTooltip(p,node);else hidePlayerTooltip();
 }
 window.addEventListener('resize',()=>{if(tipAnchor)positionPlayerTooltip();},{signal});
 window.addEventListener('scroll',()=>{if(tipAnchor)positionPlayerTooltip();},{capture:true,signal});
 signal.addEventListener('abort',()=>{hidePlayerTooltip();tooltip.remove();},{once:true});
 const dialog=el('dialog',null,'rb-tactic-dialog');page.append(dialog);
 let trigger=null;
 dialog.setAttribute('aria-labelledby','rb-tactic-dialog-title');
 dialog.addEventListener('close',()=>{if(trigger?.isConnected)trigger.focus();else page.querySelector('.rb-tactic-select')?.focus();});
 function closeDetails(){if(dialog.open)dialog.close();}
 signal.addEventListener('abort',closeDetails,{once:true});
 function applyModel(tactic){
  try{const next=applyTactic(current(),tactic,[...players.values()]);draft[mode]=next;}
  catch{message=t.cannotApply;return false;}
  selected=null;message='';updateDirty();return true;
 }
 function showDetails(id,source){
  const model=byId(id);if(busy||!model||model.mode!==mode)return;
  trigger=source;hidePlayerTooltip();dialog.replaceChildren();
  const copyText=locale.tactics[id];const title=el('h2',copyText.name);title.id='rb-tactic-dialog-title';
  const heading=el('header',null,'rb-tactic-heading'),close=button(t.close,closeDetails);
  heading.append(title,close);dialog.append(heading);
  const content=el('div',null,'rb-tactic-description'),info=el('section',null,'rb-tactic-info');
  info.append(el('p',copyText.objective,'rb-tactic-objective'));
  for(const [label,value] of [[t.strengths,copyText.strengths],[t.weaknesses,copyText.weaknesses],[t.recommended,copyText.recommendedFor],[t.flank,t[model.preferredFlank??'none']]]){const detail=el('div');detail.append(el('h3',label),el('p',value));info.append(detail);}
  const preview=el('section',null,'rb-tactic-preview');let slots=[];
  try{slots=applicableSlots(model,current().starters.length);}catch{}
  const previewFrame=el('div',null,'rb-tactic-preview-frame');
  const mini=el('div',null,'rb-pitch rb-tactic-mini');mini.setAttribute('role','img');
  mini.setAttribute('aria-label',(current().starters.length===11?t.preview:t.reduced)+': '+slots.map(s=>t.cell+' '+(Math.floor(s.cell/26)+1)+', '+(13-s.cell%26)+' — '+locale.profiles[s.profile]).join('; '));
  for(let row=0;row<13;row++)for(let col=0;col<15;col++){
   const slot=slots.find(s=>s.cell===cell(col,row));
   const square=el('span',null,'rb-pitch-cell'+(col<4||col>10?' wing':'')+(row===12?' endzone':'')+(row===0&&col>=4&&col<=10?' line':''));
   const letter=endzoneLetter(col,row);if(letter)square.append(letter);
   if(slot){square.append(el('span',null,'rb-tactic-marker'));square.title=locale.profiles[slot.profile];}mini.append(square);
  }
  previewFrame.append(mini);preview.append(previewFrame);content.append(info,preview);dialog.append(content);
  dialog.append(el('h3',t.behavior));
  const gauges=el('div',null,'rb-tactic-gauges');
  for(const [key,value] of Object.entries(model.parameters)){
   const labels=locale.parameters[key],group=el('div',null,'rb-tactic-gauge'),caption=el('div',null,'rb-tactic-gauge-label');
   caption.append(el('span',labels.name),el('span',value===null?t.notApplicable:value+'/100'));group.append(caption);
   group.title=labels.description;
   if(value!==null){const meter=el('div',null,'rb-tactic-meter'),fill=el('span',null,'rb-tactic-meter-fill');meter.setAttribute('role','meter');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');meter.setAttribute('aria-valuenow',String(value));meter.setAttribute('aria-label',labels.name+' — '+labels.description);fill.style.width=value+'%';meter.append(fill);group.append(meter);}
   group.append(el('small',labels.description));gauges.append(group);
  }
  dialog.append(gauges);
  const error=el('p',null,'rb-tactic-error');error.setAttribute('role','alert');
  const apply=button(t.apply,()=>{if(applyModel(model)){closeDetails();render();page.querySelector('.rb-tactic-select')?.focus();}else error.textContent=t.cannotApply;});
  try{applyTactic(current(),model,[...players.values()]);}catch{apply.disabled=true;error.textContent=t.cannotApply;}
  dialog.append(error,apply);
  if(!dialog.open)dialog.showModal();
 }
 function movedFormation(f,id,target){
  const next=copy(f),from=next.starters.find(p=>p.player_id===id),at=next.starters.find(p=>p.cell===target);
  if(target===null){if(from){next.starters=next.starters.filter(p=>p!==from);next.substitutes.push(id);}}
  else if(from){if(at&&at!==from)at.cell=from.cell;from.cell=target;}
  else if(next.substitutes.includes(id)){
   if(at){next.starters=next.starters.filter(p=>p!==at);next.substitutes=next.substitutes.filter(v=>v!==id);next.substitutes.push(at.player_id);}
   else next.substitutes=next.substitutes.filter(v=>v!==id);
   next.starters.push({player_id:id,cell:target});
  }
  return next;
 }
 function highlightDestinations(id){
  for(const b of layout.querySelectorAll('button[data-cell]')){
   b.classList.remove('rb-target-valid','rb-target-warning');if(!b.dataset.player)b.title=b.dataset.baseTitle??b.title;b.setAttribute('aria-label',b.dataset.baseLabel??b.getAttribute('aria-label'));
   if(!id)continue;
   const dest=movedFormation(current(),id,Number(b.dataset.cell));
   const allowed=placementStats(dest.starters.map(p=>p.cell),players.size).valid;
   b.classList.add(allowed?'rb-target-valid':'rb-target-warning');const hint=allowed?t.eligible:t.constraint;if(!b.dataset.player)b.title=(b.dataset.baseTitle??'')+' — '+hint;b.setAttribute('aria-label',(b.dataset.baseLabel??'')+' — '+hint);
  }
 }

 function move(id,target){
  if(busy||!players.has(id))return;draft[mode]=movedFormation(current(),id,target);
  selected=null;message='';updateDirty();render();if(target!==null)layout.querySelector('button[data-cell="'+target+'"]')?.focus();
 }
 function reorder(id,target){
  if(busy||id===target||!players.has(id)||!players.has(target)||players.get(id).position_id!==players.get(target).position_id)return;
  const list=current().substitutes,from=list.indexOf(id),to=list.indexOf(target);
  if(from<0||to<0)return;list.splice(from,1);list.splice(to,0,id);updateDirty();render();
 }
 function draggable(node,id){node.draggable=!busy;node.ondragstart=e=>{hidePlayerTooltip();dragged=id;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move';page.classList.add('dragging');highlightDestinations(id);};node.ondragend=()=>{dragged=null;page.classList.remove('dragging');highlightDestinations(selected);restorePlayerTooltip();};}
 function drop(node,fn){node.ondragover=e=>{if(dragged&&!busy){e.preventDefault();e.dataTransfer.dropEffect='move';}};node.ondrop=e=>{e.preventDefault();e.stopPropagation();const id=dragged;dragged=null;page.classList.remove('dragging');if(id)fn(id);};}
 function render(){
  hidePlayerTooltip();layout.replaceChildren();const f=current(),model=byId(f.tactic_id);
  const {count,target,maximum,validCount,line,left,right,minimum,legal,unique,valid}=placementStats(f.starters.map(p=>p.cell),players.size);
  const controls=el('aside',null,'rb-lineup-controls'),center=el('section',null,'rb-lineup-main'),bench=el('aside',null,'rb-lineup-bench');
  layout.append(controls,center,bench);
  const tabs=el('div',null,'rb-player-tabs');for(const [key,label] of [['offensive',t.offensive],['defensive',t.defensive]]){const b=button(label,()=>{mode=key;selected=null;message='';render();});b.disabled=busy;b.setAttribute('aria-pressed',String(mode===key));tabs.append(b);}controls.append(tabs,el('p',mode==='offensive'?t.receiving:t.kicking,'rb-lineup-mode'));
  const toolbar=el('div',null,'rb-tactic-toolbar'),field=el('label',t.tactic),select=el('select',null,'rb-tactic-select');
  for(const item of data.catalog.tactics.filter(item=>item.mode===mode)){const option=el('option',tacticName(item.id));option.value=item.id;select.append(option);}
  select.value=f.tactic_id;select.disabled=busy;
  select.onchange=()=>{const id=select.value;select.value=f.tactic_id;showDetails(id,select);};
  field.append(select);const details=button(t.details,()=>showDetails(f.tactic_id,details));details.disabled=busy;
  toolbar.append(field,details);controls.append(toolbar);
  const applied=el('div',null,'rb-tactic-applied');applied.append(el('strong',t.applied+' : '+tacticName(f.tactic_id)));
  if(isCustomized(f,model)){applied.append(el('span',t.customized,'rb-tactic-custom'));const restore=button(t.restore,()=>{applyModel(model);render();page.querySelector('.rb-tactic-select')?.focus();});restore.disabled=busy;applied.append(restore);}
  controls.append(applied);
  const pitchFrame=el('div',null,'rb-lineup-pitch-frame');
  const pitch=el('div',null,'rb-pitch');pitch.setAttribute('aria-label',t.pitch);
  for(let row=0;row<13;row++)for(let col=0;col<15;col++){
   const at=cell(col,row),starter=f.starters.find(p=>p.cell===at),p=starter&&players.get(starter.player_id);
   const b=button('',()=>{if(busy)return;if(selected&&selected!==p?.id)move(selected,at);else{selected=selected===p?.id?null:p?.id??null;render();layout.querySelector('button[data-cell="'+at+'"]')?.focus();}});
   b.dataset.cell=String(at);b.disabled=busy;
   b.className='rb-pitch-cell'+(col<4||col>10?' wing':'')+(row===12?' endzone':'')+(row===0&&col>=4&&col<=10?' line':'');
   b.setAttribute('aria-label',(p?fullName(p)+', ':'')+t.cell+' '+(col+1)+', '+(row+1));b.title=p?fullName(p)+' — '+position(p)+(unavailable(p)?' — '+t.unavailable:''):t.freeCell;
   b.dataset.baseTitle=b.title;b.dataset.baseLabel=b.getAttribute('aria-label');
   const letter=endzoneLetter(col,row);if(letter)b.append(letter);
   if(p){if(unavailable(p))b.classList.add('unavailable');b.append(portrait(p));b.dataset.player=p.id;b.removeAttribute('title');b.setAttribute('aria-pressed',String(selected===p.id));b.onpointerenter=()=>showPlayerTooltip(p,b);b.onpointerleave=restorePlayerTooltip;b.onfocus=()=>showPlayerTooltip(p,b);b.onblur=restorePlayerTooltip;b.onkeydown=e=>{if(e.key==='Escape')hidePlayerTooltip();};draggable(b,p.id);}
   drop(b,id=>move(id,at));pitch.append(b);
  }pitchFrame.append(pitch);center.append(pitchFrame);
  const stats=el('div',null,'rb-lineup-stats');for(const [label,ok] of [[t.starters+' '+count+'/'+maximum+' ('+t.min+' '+target+')',validCount],[t.line+' '+line+' / '+t.min+' '+minimum,line>=minimum],[t.leftWing+' '+left+'/2',left<=2],[t.rightWing+' '+right+'/2',right<=2],[t.legalCells,legal&&unique]]){const s=el('span',(ok?'✓ ':'! ')+label);s.className=ok?'valid':'invalid';stats.append(s);}controls.append(stats);
  const changed=changedMode(mode),save=button(busy?t.saving:t.save,async()=>{
   if(!valid||busy)return;busy=true;message='';render();
   try{const r=await request('/api/club/lineup',{method:'PUT',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrf:data.csrf,mode,version:data.version,formation:JSON.stringify(f)})});if(!r.ok)throw Error('Save refused');const next=await r.json();const other=mode==='offensive'?'defensive':'offensive',keepOther=changedMode(other);data={...next,csrf:data.csrf};saved=copy(next.lineup);draft[mode]=copy(saved[mode]);if(!keepOther)draft[other]=copy(saved[other]);players=new Map(next.players.map(p=>[p.id,p]));message=t.saved;}catch{message=t.error;}finally{busy=false;updateDirty();if(!signal.aborted)render();}
  });save.disabled=busy||!valid||!changed;
  const footer=el('div',null,'rb-lineup-save');footer.append(save,el('span',message||(!valid?t.invalid:changed?t.dirty:t.saved)));if(message===t.error){const reload=button(t.reload,async()=>{
   if(!confirm(t.reloadConfirm))return;
   busy=true;render();
   try{const response=await request('/api/club/lineup');if(!response.ok)throw Error('Reload refused');const next=await response.json();data=next;saved=copy(next.lineup);draft=copy(saved);players=new Map(next.players.map(p=>[p.id,p]));selected=null;message=t.saved;}
   catch{message=t.error;}finally{busy=false;updateDirty();if(!signal.aborted)render();}
  });footer.append(reload);}
  footer.setAttribute('aria-live','polite');controls.append(footer);
  bench.append(el('h2',t.bench+' — '+f.substitutes.length),el('p',t.priority));
  const back=button(t.returnBench,()=>move(selected,null));back.disabled=!selected||!f.starters.some(p=>p.player_id===selected);drop(back,id=>move(id,null));back.className='rb-lineup-bench-drop';bench.append(back);
  const reserves=el('div',null,'rb-lineup-reserves');bench.append(reserves);
  const groups=new Map();for(const id of f.substitutes){const p=players.get(id);if(!p)continue;if(!groups.has(p.position_id))groups.set(p.position_id,[]);groups.get(p.position_id).push(p);}
  for(const [key,list] of groups){const group=el('section',null,'rb-lineup-group');group.append(el('h3',position(list[0])));
   for(const [i,p] of list.entries()){const row=el('div',null,'rb-lineup-reserve'),pick=button('',()=>{selected=selected===p.id?null:p.id;render();[...layout.querySelectorAll('button[data-player]')].find(b=>b.dataset.player===p.id)?.focus();});pick.dataset.player=p.id;pick.disabled=busy;const summary=el('span',null,'rb-lineup-reserve-summary'),identity=el('span',null,'rb-lineup-reserve-identity'),face=el('span',null,'rb-lineup-reserve-portrait');identity.append(el('span',String(i+1),'rb-lineup-rank'),el('span',fullName(p)+(unavailable(p)?' — '+t.unavailable:''),'rb-lineup-reserve-name'));summary.append(identity,characteristics(p),skills(p));face.append(portrait(p,128));pick.append(face,summary);pick.setAttribute('aria-pressed',String(selected===p.id));draggable(pick,p.id);
    const up=button('↑',()=>reorder(p.id,list[i-1]?.id)),down=button('↓',()=>reorder(p.id,list[i+1]?.id));up.disabled=busy||i===0;down.disabled=busy||i===list.length-1;up.setAttribute('aria-label',t.moveUp+' '+fullName(p));down.setAttribute('aria-label',t.moveDown+' '+fullName(p));row.append(pick,up,down);
    drop(row,id=>{if(f.starters.some(p=>p.player_id===id))move(id,null);else reorder(id,p.id);});group.append(row);
   }reserves.append(group);
  }
  drop(bench,id=>move(id,null));bench.append(el('p',t.dragHelp,'rb-lineup-bench-help'));highlightDestinations(selected);restorePlayerTooltip();
 }
 render();
}
