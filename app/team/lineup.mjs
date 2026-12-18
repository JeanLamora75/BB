let dirty=false;
export function canLeave(){return !dirty||confirm('Quitter la composition sans enregistrer les modifications ?');}
export function unmount(){dirty=false;}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const fullName=p=>[p.first_name,p.last_name].filter(Boolean).join(' ');
const cell=(col,row)=>26*col+12-row;
export async function mount({root,signal,request,navigate}){
 dirty=false;
 const page=el('section',null,'rb-roster rb-lineup');root.replaceChildren(page);
 const header=el('div',null,'rb-roster-top'),nav=el('nav',null,'rb-roster-tabs');header.append(el('h1','Équipe / Composition'),nav);page.append(header);
 for(const [label,icon] of [['Effectif','team'],['Composition','formation'],['Entraînement','training'],['Recrutement','recruitment'],['Contrats','contracts']]){
  const b=el('button');const img=el('img');img.src='/static/roughby-icon-'+icon+'.svg';img.alt='';b.append(img,el('span',label));b.disabled=!['Effectif','Composition'].includes(label);
  if(label==='Composition')b.setAttribute('aria-current','page');if(label==='Effectif')b.onclick=()=>navigate('/game/team');nav.append(b);
 }
 const layout=el('div',null,'rb-lineup-layout');page.append(layout);
 const response=await request('/api/club/lineup');let data=await response.json();
 let labels={};try{const r=await fetch('/static/roughby-fr-positions.json',{signal});if(r.ok)labels=await r.json();}catch{}
 if(signal.aborted)return;
 const players=new Map(data.players.map(p=>[p.id,p]));
 const copy=v=>structuredClone(v);let saved=copy(data.lineup),draft=copy(saved),mode='offensive',selected=null,dragged=null,busy=false,message='';
 const unavailable=p=>p.injury_until&&Date.parse(p.injury_until)>Date.now();
 const position=p=>labels[p.position_id]?.name??p.position_id;
 const updateDirty=()=>{dirty=JSON.stringify(draft)!==JSON.stringify(saved);};
 const beforeUnload=e=>{if(dirty){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',beforeUnload,{signal});
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b;};
 const portrait=p=>{const img=el('img');img.src='/api/club-portrait/'+encodeURIComponent(p.id)+'?size=64';img.alt='';img.draggable=false;return img;};
 const current=()=>draft[mode];
 function move(id,target){
  if(busy||!players.has(id))return;const f=current(),from=f.starters.find(p=>p.player_id===id),at=f.starters.find(p=>p.cell===target);
  if(target===null){if(from){f.starters=f.starters.filter(p=>p!==from);f.substitutes.push(id);}}
  else if(from){if(at&&at!==from)at.cell=from.cell;from.cell=target;}
  else if(f.substitutes.includes(id)){
   if(at){f.starters=f.starters.filter(p=>p!==at);f.substitutes=f.substitutes.filter(v=>v!==id);f.substitutes.push(at.player_id);}
   else f.substitutes=f.substitutes.filter(v=>v!==id);
   f.starters.push({player_id:id,cell:target});
  }
  selected=null;message='';updateDirty();render();
 }
 function reorder(id,target){
  if(busy||id===target||!players.has(id)||!players.has(target)||players.get(id).position_id!==players.get(target).position_id)return;
  const list=current().substitutes,from=list.indexOf(id),to=list.indexOf(target);
  if(from<0||to<0)return;list.splice(from,1);list.splice(to,0,id);updateDirty();render();
 }
 function draggable(node,id){node.draggable=!busy;node.ondragstart=e=>{dragged=id;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move';page.classList.add('dragging');};node.ondragend=()=>{dragged=null;page.classList.remove('dragging');};}
 function drop(node,fn){node.ondragover=e=>{if(dragged&&!busy){e.preventDefault();e.dataTransfer.dropEffect='move';}};node.ondrop=e=>{e.preventDefault();e.stopPropagation();const id=dragged;dragged=null;page.classList.remove('dragging');if(id)fn(id);};}
 function render(){
  layout.replaceChildren();const f=current(),target=Math.min(11,players.size);
  const count=f.starters.length,line=f.starters.filter(p=>p.cell%26===12&&Math.floor(p.cell/26)>=4&&Math.floor(p.cell/26)<=10).length;
  const left=f.starters.filter(p=>Math.floor(p.cell/26)<4).length,right=f.starters.filter(p=>Math.floor(p.cell/26)>10).length;
  const valid=count===target&&line>=Math.min(3,count)&&left<=2&&right<=2;
  const center=el('section',null,'rb-lineup-main'),bench=el('aside',null,'rb-lineup-bench');
  layout.append(center,bench);
  const tabs=el('div',null,'rb-player-tabs');for(const [key,label] of [['offensive','Offensive'],['defensive','Défensive']]){const b=button(label,()=>{mode=key;selected=null;message='';render();});b.disabled=busy;b.setAttribute('aria-pressed',String(mode===key));tabs.append(b);}center.append(tabs,el('p',mode==='offensive'?'Réception du ballon':'Engagement vers l’adversaire'));
  center.append(el('p','Ligne médiane','rb-lineup-axis'));
  const pitch=el('div',null,'rb-pitch');pitch.setAttribute('aria-label','Demi-terrain de 15 colonnes et 13 lignes');
  for(let row=0;row<13;row++)for(let col=0;col<15;col++){
   const at=cell(col,row),starter=f.starters.find(p=>p.cell===at),p=starter&&players.get(starter.player_id);
   const b=button('',()=>{if(busy)return;if(selected&&selected!==p?.id)move(selected,at);else{selected=selected===p?.id?null:p?.id??null;render();}});
   b.className='rb-pitch-cell'+(col<4||col>10?' wing':'')+(row===12?' endzone':'')+(row===0&&col>=4&&col<=10?' line':'');
   b.setAttribute('aria-label',(p?fullName(p)+', ':'')+'Case '+(col+1)+', '+(row+1));b.title=p?fullName(p)+' — '+position(p)+(unavailable(p)?' — Indisponible':''):'Case libre';
   if(p){if(unavailable(p))b.classList.add('unavailable');b.append(portrait(p));b.setAttribute('aria-pressed',String(selected===p.id));draggable(b,p.id);}
   drop(b,id=>move(id,at));pitch.append(b);
  }center.append(pitch,el('p','En-but','rb-lineup-axis'));
  const stats=el('div',null,'rb-lineup-stats');for(const [label,ok] of [['Titulaires '+count+'/'+target,count===target],['Ligne centrale '+line+' / min. '+Math.min(3,count),line>=Math.min(3,count)],['Aile gauche '+left+'/2',left<=2],['Aile droite '+right+'/2',right<=2]]){const s=el('span',(ok?'✓ ':'! ')+label);s.className=ok?'valid':'invalid';stats.append(s);}center.append(stats);
  const changed=JSON.stringify(f)!==JSON.stringify(saved[mode]),save=button(busy?'Enregistrement…':'Sauvegarder',async()=>{
   if(!valid||busy)return;busy=true;message='';render();
   try{const r=await request('/api/club/lineup',{method:'PUT',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({csrf:data.csrf,mode,version:data.version,formation:JSON.stringify(f)})});const next=await r.json();data={...next,csrf:data.csrf};saved=copy(next.lineup);draft[mode]=copy(saved[mode]);message='Composition enregistrée.';}catch{message='Échec de sauvegarde ou conflit : vos modifications sont conservées. Rechargez après avoir noté vos choix.';}finally{busy=false;updateDirty();if(!signal.aborted)render();}
  });save.disabled=busy||!valid||!changed;
  const footer=el('div',null,'rb-lineup-save');footer.append(save,el('span',message||(!valid?'Corrigez les contraintes avant de sauvegarder.':changed?'Modifications non enregistrées':'Composition enregistrée.')));center.append(footer);
  bench.append(el('h2','Remplaçants — '+f.substitutes.length),el('p','Ordre de priorité par poste'));
  const back=button('Remettre le joueur sélectionné sur le banc',()=>move(selected,null));back.disabled=!selected||!f.starters.some(p=>p.player_id===selected);drop(back,id=>move(id,null));bench.append(back);
  const groups=new Map();for(const id of f.substitutes){const p=players.get(id);if(!p)continue;if(!groups.has(p.position_id))groups.set(p.position_id,[]);groups.get(p.position_id).push(p);}
  for(const [key,list] of groups){const group=el('section',null,'rb-lineup-group');group.append(el('h3',position(list[0])));
   for(const [i,p] of list.entries()){const row=el('div',null,'rb-lineup-reserve'),pick=button('',()=>{selected=selected===p.id?null:p.id;render();});pick.append(portrait(p),el('span',(i+1)+'. '+fullName(p)+(unavailable(p)?' — Indisponible':'')));pick.setAttribute('aria-pressed',String(selected===p.id));draggable(pick,p.id);
    const up=button('↑',()=>reorder(p.id,list[i-1]?.id)),down=button('↓',()=>reorder(p.id,list[i+1]?.id));up.disabled=busy||i===0;down.disabled=busy||i===list.length-1;up.setAttribute('aria-label','Monter '+fullName(p));down.setAttribute('aria-label','Descendre '+fullName(p));row.append(pick,up,down);
    drop(row,id=>{if(f.starters.some(p=>p.player_id===id))move(id,null);else reorder(id,p.id);});group.append(row);
   }bench.append(group);
  }
  drop(bench,id=>move(id,null));bench.append(el('p','Glissez un portrait, ou sélectionnez-le puis choisissez une case.'));
 }
 render();
}
