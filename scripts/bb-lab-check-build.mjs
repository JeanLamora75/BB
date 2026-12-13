import {readdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
async function list(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){if(['src','lab','dist'].includes(dir)&&e.name==='world')continue;const p=join(dir,e.name);if(e.isDirectory())out.push(...await list(p));else if(/\.(ts|js|mjs|css|html)$/.test(e.name)&&e.name!=='offline-assets.js')out.push(p.replaceAll('\\','/'));}return out;}
const paths=[...await list('src'),...await list('lab'),...await list('dist'),'package.json','pnpm-lock.yaml','tsconfig.json','scripts/bb-lab-server.mjs','scripts/bb-lab-offline.mjs','lab/offline-assets.js','scripts/bb-lab-check-build.mjs','scripts/shared-references.mjs','data/references/races.json','data/references/positions.json','data/references/skills.json','data/references/player_profiles.json'].sort();
const h=createHash('sha256');for(const p of paths){h.update(p+'\0');h.update((await readFile(p,'utf8')).replace(/\r\n/g,'\n'));h.update('\0');}
const fingerprint=h.digest('hex');
if(process.argv.includes('--generate')){const {writeFile}=await import('node:fs/promises');await writeFile('dist/BB-BUILD.sha256',fingerprint+'\n');}
else if((await readFile('dist/BB-BUILD.sha256','utf8')).trim()!==fingerprint)throw Error('Distribution obsolete ou modifiee : recuperer la derniere publication GitHub.');
console.log('[BB] Distribution verifiee : '+fingerprint.slice(0,12));
