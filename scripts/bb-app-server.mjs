import { spawn } from 'node:child_process';
import { createApplicationServer } from '../server/application.mjs';

const rawPort = process.env.BB_APP_PORT ?? '3000';
if (!/^\d+$/.test(rawPort) || Number(rawPort) > 65535) {
  console.error('BB_APP_PORT invalide (0 à 65535).');
  process.exitCode = 1;
} else {
  const server = createApplicationServer();
  server.on('error', error => {
    console.error('Serveur BB : ' + error.message);
    process.exitCode = 1;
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
