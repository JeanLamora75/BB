// APP01: route identifiers are independent of physical file paths.
export const publicRoutes = Object.freeze([
  '/', '/register', '/login', '/forgot-password', '/reset-password', '/legal', '/privacy',
]);
export const gameRoutes = Object.freeze([
  '/game', '/game/onboarding', '/game/office', '/game/inbox', '/game/team',
  '/game/staff', '/game/finances', '/game/facilities', '/game/world',
  '/game/recruitment', '/game/competitions', '/game/match', '/game/settings',
]);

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
  if (path === '/static/app02.css') return { kind: 'public-asset', path };
  return null;
}
