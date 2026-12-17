import {state,routeLink} from '/static/roughby-module-ui.mjs';
const titles={
  '/game/inbox':'Courrier','/game/team':'Équipe','/game/staff':'Personnel','/game/finances':'Finances','/game/facilities':'Infrastructures','/game/world':'Monde','/game/recruitment':'Recrutement','/game/competitions':'Compétitions','/game/match':'Match','/game/settings':'Paramètres'
};
export function mount({root}) {
  const panel=state(root,titles[location.pathname]||'Module','Ce module n’est pas encore disponible dans Roughby.');
  if(location.pathname==='/game/world') panel.append(document.createTextNode('La World Map V3 existante reste accessible par son lanceur spécialisé. Son intégration dans le Shell relève d’APP07.'));
  const links=document.createElement('div'); links.className='office-links'; links.append(routeLink('/game/office','Retour au bureau','')); panel.append(links);
}
export function unmount() {}
