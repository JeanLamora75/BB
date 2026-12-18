import { element, routeLink } from '/static/roughby-module-ui.mjs';
function icon(name) {
  const img=element('img',undefined,'office-icon');
  img.src='/static/roughby-icon-'+name+'.svg'; img.alt=''; img.setAttribute('aria-hidden','true');
  return img;
}
function entry(path,label,detail,name) {
  const a=routeLink(path,label,detail);
  const copy=element('span',undefined,'office-link-copy');
  copy.append(...Array.from(a.childNodes));
  const arrow=element('span','›','office-chevron'); arrow.setAttribute('aria-hidden','true');
  a.append(icon(name),copy,arrow); return a;
}
export async function mount({root,signal,request}) {
  const response=await request('/api/session');
  const session=await response.json();
  if(!session.clubInitialized||!session.clubId) throw Error('Club non initialisé');
  const club=await (await request('/api/clubs/'+encodeURIComponent(session.clubId))).json();
  if(signal.aborted) return;
  const office=element('section',undefined,'office');
  const scene=element('div',undefined,'office-scene');
  scene.setAttribute('role','img');
  scene.setAttribute('aria-label','Illustration du bureau du manager');
  const panel=element('section',undefined,'panel office-dashboard');
  const header=element('header',undefined,'office-heading');
  header.append(element('h2','Aujourd’hui'),element('p','Votre club vous attend.'),icon('quill'));
  panel.append(header);
  const treasury=club.treasury==null?'Trésorerie indisponible':new Intl.NumberFormat('fr-FR').format(club.treasury)+' PO';
  const global=document.querySelector('.global-status span:last-child');
  if(global&&club.treasury!=null)global.textContent='Trésorerie : '+treasury;
  const match=element('section',undefined,'office-match');
  const matchTitle=element('h3',undefined,'office-match-title');
  matchTitle.append(icon('ball'),element('span','Prochain match'));
  match.append(matchTitle,element('p','Prochaine rencontre : information indisponible.','office-match-detail'));
  panel.append(match);
  const links=element('div',undefined,'office-links');
  links.append(entry('/game/inbox','Courrier','Indisponible','mail'),
    entry('/game/team','Effectif',Array.isArray(club.players)?club.players.length+' joueurs':'Effectif indisponible','team'),
    entry('/game/finances','Finances',treasury,'coins'),
    entry('/game/facilities','Installations','Consulter','club'));
  panel.append(links,element('p','Alertes et progression temporelle indisponibles.','muted office-unavailable'));
  const advance=element('button',undefined,'office-advance');
  advance.append(element('span','Continuer la journée'));
  const arrow=element('span','»'); arrow.setAttribute('aria-hidden','true'); advance.append(arrow);
  advance.disabled=true; panel.append(advance);
  office.append(scene,panel); root.replaceChildren(office);
}
export function unmount() {}
