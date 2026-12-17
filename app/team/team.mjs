import {element,management} from '/static/roughby-module-ui.mjs';

export function mount({root,signal}) {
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
  function show(index) {
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    panel.replaceChildren(element('h2',views[index]));
    if(index===0) {
      const pitch=element('div',undefined,'team-pitch');
      pitch.append(element('p','Composition indisponible')); panel.append(pitch);
    } else if(index===1) {
      const scroll=element('div',undefined,'table-scroll');
      const table=element('table',undefined,'roster-table');
      const head=element('thead'), headings=element('tr');
      for(const title of ['Joueur','Poste','État']) {
        const cell=element('th',title); cell.scope='col'; headings.append(cell);
      }
      head.append(headings);
      const body=element('tbody'), row=element('tr');
      const cell=element('td','Effectif indisponible'); cell.colSpan=3; row.append(cell); body.append(row);
      table.append(head,body); scroll.append(table); panel.append(scroll);
    } else {
      panel.append(element('p','Aucune fiche ne peut être ouverte tant que les données des joueurs ne sont pas disponibles.','status-note'));
    }
  }
  page.append(controls,panel); show(0);
}
export function unmount() {}
