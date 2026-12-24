import {EVENT_ILLUSTRATIONS,EVENT_ILLUSTRATION_BASE} from '../src/events/illustrations.mjs';
import {isWorldResource} from './world/resources.mjs';
// APP01: route identifiers are independent of physical file paths.
export const publicRoutes = Object.freeze([
  '/', '/register', '/login', '/forgot-password', '/reset-password', '/legal', '/privacy',
]);
export const gameRoutes = Object.freeze([
  '/game', '/game/onboarding', '/game/office', '/game/inbox', '/game/team', '/game/composition',
  '/game/staff', '/game/finances', '/game/facilities', '/game/world',
  '/game/recruitment', '/game/competitions', '/game/match', '/game/settings',
]);

// APP06: explicit, reviewed public presentation resources. No general asset mapping.
export const presentationAssets = Object.freeze({
  '/app/shared/event-modal.mjs': ['app/shared/event-modal.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-event-modal.css': ['app/shared/event-modal.css','text/css; charset=utf-8'],
  '/src/events/illustrations.mjs': ['src/events/illustrations.mjs','text/javascript; charset=utf-8'],
  ...Object.fromEntries(Object.values(EVENT_ILLUSTRATIONS).map(file=>[EVENT_ILLUSTRATION_BASE+file,['assets/ui/illustrations/'+file,'image/webp',true]])),
  '/static/training-strength.webp': ['assets/ui/illustrations/training-strength.webp','image/webp',true],
  '/static/training-agility.webp': ['assets/ui/illustrations/training-agility.webp','image/webp',true],
  '/static/training-movement.webp': ['assets/ui/illustrations/training-movement.webp','image/webp',true],
  '/static/training-d6-1.webp': ['assets/ui/illustrations/training-d6-1.webp','image/webp',true],
  '/static/training-d6-2.webp': ['assets/ui/illustrations/training-d6-2.webp','image/webp',true],
  '/static/training-d6-3.webp': ['assets/ui/illustrations/training-d6-3.webp','image/webp',true],
  '/static/training-d6-4.webp': ['assets/ui/illustrations/training-d6-4.webp','image/webp',true],
  '/static/training-d6-5.webp': ['assets/ui/illustrations/training-d6-5.webp','image/webp',true],
  '/static/training-d6-6.webp': ['assets/ui/illustrations/training-d6-6.webp','image/webp',true],
  '/static/training-result-success.webp': ['assets/ui/textures/training-result-success.webp','image/webp',true],
  '/static/training-result-neutral.webp': ['assets/ui/textures/training-result-neutral.webp','image/webp',true],
  '/static/training-result-injury.webp': ['assets/ui/textures/training-result-injury.webp','image/webp',true],
  '/static/roughby-home.css': ['app/public/home.css','text/css; charset=utf-8'],
  '/static/roughby-home.mjs': ['app/public/home.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-home-hero.webp': ['assets/ui/illustrations/roughby-home-hero.webp','image/webp',true],
  '/static/roughby-home-emblem.webp': ['assets/ui/illustrations/roughby-home-emblem.webp','image/webp',true],
  '/static/home-banner-login.webp': ['assets/ui/illustrations/home-banner-login.webp','image/webp',true],
  '/static/home-banner-register.webp': ['assets/ui/illustrations/home-banner-register.webp','image/webp',true],
  '/static/home-button-red.webp': ['assets/ui/textures/home-button-red.webp','image/webp',true],
  '/static/home-gold-divider.webp': ['assets/ui/textures/home-gold-divider.webp','image/webp',true],
  '/static/home-header-texture.webp': ['assets/ui/textures/home-header-texture.webp','image/webp',true],
  '/static/home-ornament-divider.webp': ['assets/ui/textures/home-ornament-divider.webp','image/webp',true],
  '/static/home-parchment-frame.webp': ['assets/ui/textures/home-parchment-frame.webp','image/webp',true],
  '/static/home-slogan-underline.webp': ['assets/ui/textures/home-slogan-underline.webp','image/webp',true],
  '/static/home-icon-club.webp': ['assets/ui/icons/home-icon-club.webp','image/webp',true],
  '/static/home-icon-league.webp': ['assets/ui/icons/home-icon-league.webp','image/webp',true],
  '/static/home-icon-recruit.webp': ['assets/ui/icons/home-icon-recruit.webp','image/webp',true],
  '/static/home-icon-world.webp': ['assets/ui/icons/home-icon-world.webp','image/webp',true],
  '/static/app02.css': ['app/public/app02.css','text/css; charset=utf-8'],
  '/static/roughby.css': ['app/shared/roughby.css','text/css; charset=utf-8'],
  '/static/roughby-shell.css': ['app/shell/shell.css','text/css; charset=utf-8'],
  '/static/roughby-shell.mjs': ['app/shell/shell.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-module-ui.mjs': ['app/shared/module-ui.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-world.mjs': ['app/world/shell-module.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-office.mjs': ['app/office/office.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-onboarding.mjs': ['app/onboarding/onboarding.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-unavailable.mjs': ['app/shell/unavailable.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-password.mjs': ['app/auth/password.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-fr-positions.json': ['locales/fr/positions.json','application/json; charset=utf-8'],
  '/static/roughby-fr-races.json': ['locales/fr/races.json','application/json; charset=utf-8'],
  '/static/roughby-fr-skills.json': ['locales/fr/skills.json','application/json; charset=utf-8'],
  '/static/roughby-fr-injuries.json': ['locales/fr/injuries.json','application/json; charset=utf-8'],
  '/static/roughby-en-injuries.json': ['locales/en/injuries.json','application/json; charset=utf-8'],
  '/static/roughby-fr-tactics.json': ['locales/fr/tactics.json','application/json; charset=utf-8'],
  '/static/roughby-tactics.mjs': ['app/shared/tactics.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-lineup.mjs': ['app/team/lineup.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-training-request.mjs': ['app/team/training-request.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-training-result.mjs': ['app/team/training-result.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-recruitment.mjs': ['app/team/recruitment.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-team.mjs': ['app/team/team.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-staff.mjs': ['app/staff/staff.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-finances.mjs': ['app/finances/finances.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-facilities.mjs': ['app/facilities/facilities.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-icon-office.svg': ['assets/ui/icons/office.svg','image/svg+xml'],
  '/static/roughby-icon-formation.svg': ['assets/ui/icons/formation.svg','image/svg+xml',true],
  '/static/roughby-icon-training.svg': ['assets/ui/icons/training.svg','image/svg+xml',true],
  '/static/roughby-icon-recruitment.svg': ['assets/ui/icons/recruitment.svg','image/svg+xml',true],
  '/static/roughby-icon-contracts.svg': ['assets/ui/icons/contracts.svg','image/svg+xml',true],
  '/static/roughby-icon-search.svg': ['assets/ui/icons/search.svg','image/svg+xml',true],
  '/static/roughby-icon-morale-happy.svg': ['assets/ui/icons/morale-happy.svg','image/svg+xml',true],
  '/static/roughby-icon-morale-neutral.svg': ['assets/ui/icons/morale-neutral.svg','image/svg+xml',true],
  '/static/roughby-icon-morale-unhappy.svg': ['assets/ui/icons/morale-unhappy.svg','image/svg+xml',true],
  '/static/roughby-icon-team.svg': ['assets/ui/icons/team.svg','image/svg+xml'],
  '/static/roughby-icon-club.svg': ['assets/ui/icons/club.svg','image/svg+xml'],
  '/static/roughby-icon-world.svg': ['assets/ui/icons/world.svg','image/svg+xml'],
  '/static/roughby-icon-more.svg': ['assets/ui/icons/more.svg','image/svg+xml'],
  '/static/roughby-hero.webp': ['assets/ui/public/hero-stadium.webp','image/webp',true],
  '/static/roughby-office.webp': ['assets/ui/office/manager-office.webp','image/webp',true],
  '/static/roughby-nav-active.webp': ['assets/ui/textures/nav-active.webp','image/webp',true],
  '/static/roughby-nav-inactive.webp': ['assets/ui/textures/nav-inactive.webp','image/webp',true],
  '/static/roughby-office-parchment.webp': ['assets/ui/textures/parchment.webp','image/webp',true],
  '/static/roughby-logo.webp': ['assets/ui/roughby-logo.webp','image/webp',true],
  '/static/roughby-icon-division-laurel.svg': ['assets/ui/icons/division-laurel.svg','image/svg+xml',true],
  '/static/roughby-icon-calendar.svg': ['assets/ui/icons/calendar.svg','image/svg+xml',true],
  '/static/roughby-icon-bell.svg': ['assets/ui/icons/bell.svg','image/svg+xml',true],
  '/static/roughby-icon-settings.svg': ['assets/ui/icons/settings.svg','image/svg+xml',true],
  '/static/roughby-icon-mail.svg': ['assets/ui/icons/mail.svg','image/svg+xml'],
  '/static/roughby-icon-coins.svg': ['assets/ui/icons/coins.svg','image/svg+xml'],
  '/static/roughby-icon-ball.svg': ['assets/ui/icons/ball.svg','image/svg+xml'],
  '/static/roughby-icon-quill.svg': ['assets/ui/icons/quill.svg','image/svg+xml'],
  '/static/roughby-parchment.svg': ['assets/world/textures/parchemin-eprouve.svg','image/svg+xml'],
});
// Dynamic assets use server-generated immutable UUID filenames only.
export function resolvePresentationAsset(path){
 if(Object.hasOwn(presentationAssets,path))return presentationAssets[path];
 if(typeof path==='string'&&/^\/assets\/ui\/illustrations\/event-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/.test(path))return [path.slice(1),'image/webp',true];
 return null;
}
// Reject ambiguous or non-canonical paths before any URL normalization.
export function classifyRequestTarget(target) {
  if (typeof target !== 'string') return null;
  const path = target.split('?')[0];
  if (!/^\/[a-zA-Z0-9_./-]*$/.test(path) || path.includes('//') ||
      path.split('/').some(part => part === '.' || part === '..')) return null;
  if (path === '/logout') return { kind: 'auth-action', path };
  if (path === '/api/health') return { kind: 'health', path };
  if (path === '/api' || path.startsWith('/api/')) return { kind: 'private-api', path };
  if (gameRoutes.includes(path)) return { kind: 'private-page', path };
  if (publicRoutes.includes(path)) return { kind: 'public-page', path };
  if (isWorldResource(path)) return {kind:'private-world',path};
  if (resolvePresentationAsset(path)) return { kind: 'public-asset', path };
  return null;
}
