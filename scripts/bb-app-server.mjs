import { spawn } from 'node:child_process';
import { createApplicationServer } from '../server/application.mjs';
import { pathToFileURL } from 'node:url';
import { isAbsolute } from 'node:path';

const rawPort = process.env.BB_APP_PORT ?? '3000';
if (!/^\d+$/.test(rawPort) || Number(rawPort) > 65535) {
  console.error('BB_APP_PORT invalide (0 à 65535).');
  process.exitCode = 1;
} else if (process.env.NODE_ENV === 'production') {
  console.error('APP03 : déploiement production/TLS non qualifié.');
  process.exitCode = 1;
} else {
  let pool, auth;
  try {
    const { readCredentials } = await import('../src/data-studio/database.mjs');
    const secrets = await readCredentials().catch(e=>{if(e.code==='ENOENT') return null;throw e;});
    if (process.env.BB_AUTH_DATABASE_URL || secrets) {
      const { createPool, localGameUrl } = await import('../server/persistence/postgres.mjs');
      const { postgresAuthStore } = await import('../server/persistence/auth-store.mjs');
      ({pool} = await createPool('app','runtime',process.env.BB_AUTH_DATABASE_URL ?? localGameUrl('app',secrets)));
      await pool.query('SELECT a.id FROM bb_game.accounts a LEFT JOIN bb_game.sessions s ON s.account_id=a.id LEFT JOIN bb_game.password_reset_tokens r ON r.account_id=a.id LEFT JOIN bb_game.managers m ON m.account_id=a.id LEFT JOIN bb_game.clubs c ON c.manager_id=m.id LIMIT 0');
      let mailer = null;
      if (process.env.BB_AUTH_MAILER_MODULE) {
        const path = process.env.BB_AUTH_MAILER_MODULE;
        if (!isAbsolute(path)) throw Error('Transport non autorisé');
        ({sendPasswordReset:mailer} = await import(pathToFileURL(path).href));
        if (typeof mailer !== 'function') throw Error('Transport invalide');
      }
      auth = {store:postgresAuthStore(pool),mailer};
      const {rows:[foundation]}=await pool.query("SELECT to_regclass('bb_game.club_initializations') IS NOT NULL AS ready");
      if(foundation.ready){
        const [{createClubInitialization},{postgresClubRepository},{productionClubPortraits}]=await Promise.all([import('../server/club/initialization.mjs'),import('../server/club/repository.mjs'),import('../server/club/portraits.mjs')]);
        auth.clubInitialization=createClubInitialization({repository:postgresClubRepository(pool),portraits:productionClubPortraits});
      }
    } else console.log('APP03 : PostgreSQL non configuré, accès privé fermé.');
  } catch {
    if(pool) await pool.end().catch(()=>{});
    console.error('APP03 : connexion ou migration non disponible ; démarrage refusé.');
    process.exit(1);
  }
  const server = createApplicationServer({auth});
  server.on('close', () => { if(pool) void pool.end(); });
  server.on('error', error => {
    console.error('Serveur BB : ' + error.message);
    process.exitCode = 1;
    if(pool) void pool.end();
  });
  // APP02 is deliberately local-only. Network deployment is not qualified.
  server.listen(Number(rawPort), '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + server.address().port;
    console.log('BB : ' + url);
    if (process.argv.includes('--open') && process.platform === 'win32') {
      const child = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { stdio: 'ignore', windowsHide: true });
      child.on('error', () => console.error('Ouvrir ' + url));
      child.unref();
    }
  });
}
