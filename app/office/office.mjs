import { element, routeLink } from '/static/roughby-module-ui.mjs';
export async function mount({root,signal,request}) {
  const response=await request('/api/session');
  const session=await response.json();
  if(!session.clubInitialized||!session.clubId) throw Error('Club non initialisé');
  const club=await (await request('/api/clubs/'+encodeURIComponent(session.clubId))).json();
  if(signal.aborted) return;
  const office=element('section',undefined,'office');
  const scene=element('div',undefined,'office-scene');
  const intro=element('div'); intro.append(element('p','Bureau du manager'),element('h1',club.name||'Votre club'),element('p','Bienvenue dans votre espace de gestion.'));
  if(club.banner_config){const img=element('img');img.src='/api/club-banner';img.alt='Bannière du club';img.className='founding-banner';intro.append(img);}
  if(club.village)intro.append(element('p',club.village));
  scene.append(intro);
  const panel=element('section',undefined,'panel'); panel.append(element('h2','Aujourd’hui'),element('p',club.treasury==null?'Trésorerie indisponible':`Trésorerie : ${club.treasury} PO`),element('p',Array.isArray(club.players)?`Effectif : ${club.players.length} joueurs`:'Effectif indisponible'));
  const global=document.querySelector('.global-status span:last-child');if(global&&club.treasury!=null)global.textContent=`Trésorerie : ${club.treasury} PO`;
  const match=element('p','Prochaine rencontre : information indisponible.','status-note'); panel.append(match);
  const links=element('div',undefined,'office-links');
  links.append(routeLink('/game/inbox','Courrier','Indisponible'),routeLink('/game/team','Effectif','Consulter'),routeLink('/game/finances','Finances','Consulter'),routeLink('/game/facilities','Infrastructures','Consulter'));
  panel.append(links,element('p','Alertes et progression temporelle indisponibles.','muted'));
  const advance=element('button','Continuer la journée'); advance.disabled=true; panel.append(advance);
  office.append(scene,panel); root.replaceChildren(office);
}
export function unmount() {}
