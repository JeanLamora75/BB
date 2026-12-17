// APP01: route identifiers are independent of physical file paths.
export const publicRoutes = Object.freeze([
  '/', '/register', '/login', '/forgot-password', '/reset-password', '/legal', '/privacy',
]);
export const gameRoutes = Object.freeze([
  '/game', '/game/onboarding', '/game/office', '/game/inbox', '/game/team',
  '/game/staff', '/game/finances', '/game/facilities', '/game/world',
  '/game/recruitment', '/game/competitions', '/game/match', '/game/settings',
]);

// APP06: explicit, reviewed public presentation resources. No general asset mapping.
export const presentationAssets = Object.freeze({
  '/static/app02.css': ['app/public/app02.css','text/css; charset=utf-8'],
  '/static/roughby.css': ['app/shared/roughby.css','text/css; charset=utf-8'],
  '/static/roughby-shell.css': ['app/shell/shell.css','text/css; charset=utf-8'],
  '/static/roughby-shell.mjs': ['app/shell/shell.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-module-ui.mjs': ['app/shared/module-ui.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-office.mjs': ['app/office/office.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-onboarding.mjs': ['app/onboarding/onboarding.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-unavailable.mjs': ['app/shell/unavailable.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-password.mjs': ['app/auth/password.mjs','text/javascript; charset=utf-8'],
  '/static/roughby-parchment.svg': ['assets/world/textures/parchemin-eprouve.svg','image/svg+xml'],
});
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
  if (Object.hasOwn(presentationAssets,path)) return { kind: 'public-asset', path };
  return null;
}
