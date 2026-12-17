import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { classifyRequestTarget } from './routes.mjs';
import { createAuthHandler } from './auth/http.mjs';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const headings = new Map([
  ['/login', 'Connexion'], ['/register', 'Inscription'],
  ['/forgot-password', 'Mot de passe oublié'], ['/reset-password', 'Réinitialisation'],
  ['/legal', 'Mentions légales'], ['/privacy', 'Confidentialité'],
]);
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};
function send(req, res, status, body = '', type = 'text/plain; charset=utf-8', extra = {}) {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.writeHead(status, { ...headers, 'Content-Type': type, 'Content-Length': bytes.length, ...extra });
  res.end(req.method === 'HEAD' ? undefined : bytes);
}
function unavailablePage(path) {
  // The titles are constants, never interpolated from arbitrary input.
  const title = headings.get(path);
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BB — ${title}</title><link rel="stylesheet" href="/static/app02.css"></head><body><main><h1>${title}</h1><p>Cette fonctionnalité n'est pas encore disponible.</p><a href="/">Retour à l'accueil BB</a></main></body></html>`;
}

export function createApplicationServer({ root = defaultRoot, auth = null } = {}) {
  const handleAuth = auth ? createAuthHandler(auth) : null;
  // Exact paths only: no URL-to-filesystem mapping, no recursive public root.
  const rootPath = resolve(root);
  async function publicFile(relativePath) {
    const canonicalRoot = await realpath(rootPath);
    const file = join(canonicalRoot, relativePath);
    if (await realpath(file) !== file) throw new Error('Public asset path rejected');
    return readFile(file);
  }
  return createServer(async (req, res) => {
    try {
      const route = classifyRequestTarget(req.url);
      if (!route) return send(req, res, 404, 'Introuvable');
      if (handleAuth) {
        const hosts = ['127.0.0.1:', 'localhost:'].map(host => host + req.socket.localPort);
        if (!hosts.includes(req.headers.host)) return send(req,res,403,'Hôte non autorisé');
        const origin = 'http://' + req.headers.host;
        if (route.kind === 'private-api' || route.kind === 'private-page' || route.kind === 'auth-action' ||
            ['/login','/register','/forgot-password','/reset-password'].includes(route.path)) {
          return await handleAuth(req,res,route,send,origin);
        }
      }
      if (route.kind === 'auth-action') return send(req,res,404,'Introuvable');
      // Without an explicit PostgreSQL configuration, stay fail-closed (APP02).
      // Keep all private APIs fail-closed, including unsupported mutation methods.
      if (route.kind === 'private-api') {
        return send(req, res, 401, JSON.stringify({ error: 'authentication_required' }), 'application/json; charset=utf-8');
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return send(req, res, 405, 'Méthode non autorisée', undefined, { Allow: 'GET, HEAD' });
      }
      if (route.kind === 'private-page') return send(req, res, 302, '', undefined, { Location: '/login' });
      if (route.kind === 'health') {
        return send(req, res, 200, JSON.stringify({ status: 'ok', stage: 'APP02' }), 'application/json; charset=utf-8');
      }
      if (route.kind === 'public-asset') {
        return send(req, res, 200, await publicFile('app/public/app02.css'), 'text/css; charset=utf-8');
      }
      const body = route.path === '/' ? (handleAuth ? (await publicFile('app/public/index.html')).toString('utf8').replace('Socle technique — APP02. L’application de jeu et les comptes ne sont pas encore disponibles.', 'Comptes BB — les interfaces de jeu restent en préparation.') : await publicFile('app/public/index.html')) : unavailablePage(route.path);
      return send(req, res, 200, body, 'text/html; charset=utf-8');
    } catch (error) {
      const status = [400,403,413,415,429].includes(error?.status) ? error.status : 500;
      if (!res.headersSent) send(req, res, status, status===500 ? 'Erreur interne' : 'Requête refusée',undefined,status===413?{Connection:'close'}:status===429?{'Retry-After':'60'}:{});
      else res.destroy();
    }
  });
}
