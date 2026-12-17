import {element,management} from '/static/roughby-module-ui.mjs';

export function mount({root,signal,request}) {
  const page=management(root,'Équipe','Les données de l’effectif ne sont pas encore reliées à ce module. Leur absence ne signifie pas que le club ne possède aucun joueur.');
  const controls=element('div',undefined,'team-switch');
  controls.setAttribute('role','group'); controls.setAttribute('aria-label','Vues de l’équipe');
  const panel=element('section',undefined,'panel'); panel.id='team-view';
  const views=['Composition','Liste des joueurs','Fiche joueur'];
  const buttons=views.map((view,index)=>{
    const button=element('button',view); button.type='button';
    button.setAttribute('aria-controls',panel.id);
    button.addEventListener('click',()=>show(index),{signal});
    controls.append(button); return button;
  });
  let players=null,activeIndex=0,selectedPlayer=null;
  function show(index) {
    activeIndex=index;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    panel.replaceChildren(element('h2',views[index]));
    if(index===0) {
      const pitch=element('div',undefined,'team-pitch');
      if(players){const group=element('ul');for(const position of [...new Set(players.map(p=>p.position_id))])group.append(element('li',`${position} : ${players.filter(p=>p.position_id===position).length}`));pitch.append(group);}else pitch.append(element('p','Composition indisponible')); panel.append(pitch);
    } else if(index===1) {
      const scroll=element('div',undefined,'table-scroll');
      const table=element('table',undefined,'roster-table');
      const head=element('thead'), headings=element('tr');
      for(const title of ['Joueur','Poste','État']) {
        const cell=element('th',title); cell.scope='col'; headings.append(cell);
      }
      head.append(headings);
      const body=element('tbody'), row=element('tr');
      if(players){for(const p of players){const tr=element('tr');const name=element('td');const open=element('button',`${p.first_name} ${p.last_name??''}`);open.type='button';open.addEventListener('click',()=>{selectedPlayer=p;show(2);},{signal});name.append(open);tr.append(name,element('td',p.position_id),element('td','Initialisé'));body.append(tr);}}else{const cell=element('td','Effectif indisponible'); cell.colSpan=3; row.append(cell); body.append(row);}
      table.append(head,body); scroll.append(table); panel.append(scroll);
    } else {
      if(selectedPlayer){const p=selectedPlayer;const img=element('img');img.src='/api/club-portrait/'+encodeURIComponent(p.id);img.alt='Portrait';img.className='founding-banner';panel.append(img,element('h3',`${p.first_name} ${p.last_name??''}`),element('p',`${p.position_id} · MA ${p.ma} · ST ${p.st} · AG ${p.ag} · AV ${p.av}`));}else panel.append(element('p','Aucune fiche ne peut être ouverte tant que les données des joueurs ne sont pas disponibles.','status-note'));
    }
  }
  page.append(controls,panel); show(0);
  if(request)void (async()=>{try{const session=await (await request('/api/session')).json();const club=await (await request('/api/clubs/'+encodeURIComponent(session.clubId))).json();if(signal?.aborted||!Array.isArray(club.players))return;players=club.players;page.querySelector('.status-note').textContent=`${players.length} joueurs rattachés au club.`;show(activeIndex);}catch{}})();
}
export function unmount() {}
