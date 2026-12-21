import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { classifyRequestTarget, resolvePresentationAsset } from './routes.mjs';
import { createWorldResources } from './world/resources.mjs';
import { createAuthHandler } from './auth/http.mjs';

import { publicPage } from '../app/shared/pages.mjs';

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
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};
function send(req, res, status, body = '', type = 'text/plain; charset=utf-8', extra = {}) {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.writeHead(status, { ...headers, 'Content-Type': type, 'Content-Length': bytes.length, ...extra });
  res.end(req.method === 'HEAD' ? undefined : bytes);
}
function unavailablePage(path) {
  // The titles are constants, never interpolated from arbitrary input.
  const title = headings.get(path);
  return publicPage(title,"<p>Cette fonctionnalité n'est pas encore disponible.</p>");
}

export function createApplicationServer({ root = defaultRoot, auth = null } = {}) {
  const handleAuth = auth ? createAuthHandler(auth) : null;
  const serveWorld = createWorldResources(root);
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
        if (route.kind === 'private-world' || route.kind === 'private-api' || route.kind === 'private-page' || route.kind === 'auth-action' ||
            ['/login','/register','/forgot-password','/reset-password'].includes(route.path)) {
          return await handleAuth(req,res,route,send,origin,serveWorld);
        }
      }
      if (route.kind === 'private-world') return send(req,res,404,'Introuvable');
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
        const [file,type,optional]=resolvePresentationAsset(route.path);
        try { return send(req,res,200,await publicFile(file),type); }
        catch(error) {
          if(optional && error.code==='ENOENT') return send(req,res,404,'Introuvable');
          throw error;
        }
      }
      const body = route.path === '/' ? await publicFile('app/public/index.html') : unavailablePage(route.path);
      return send(req, res, 200, body, 'text/html; charset=utf-8', route.path === '/' ? {'Referrer-Policy':'strict-origin','Content-Security-Policy':"default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"} : {});
    } catch (error) {
      const status = [400,403,409,413,415,429,503].includes(error?.status) ? error.status : 500;
      if (!res.headersSent) send(req, res, status, status===500 ? 'Erreur interne' : 'Requête refusée',undefined,status===413?{Connection:'close'}:status===429?{'Retry-After':'60'}:{});
      else res.destroy();
    }
  });
}
